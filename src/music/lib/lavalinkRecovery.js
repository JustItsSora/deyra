// src/music/lib/lavalinkRecovery.js
//
// Recuperación cuando la sesión de Lavalink murió.
//
// Qué pasa: Lavalink vive del otro lado de un websocket. Si el proceso se
// reinicia (deploy, OOM, crash) la sesión anterior deja de existir, pero los
// reproductores de Kazagumo siguen en memoria apuntando a esa sesión muerta.
// El siguiente update de voz (play, skip, mover de canal, el job de 24/7)
// hace un PUT a /v4/sessions/<sesión-vieja>/players/<guild> y Lavalink
// responde 404 "Session not found".
//
// Shoukaku no atrapa ese rechazo (Player.sendServerUpdate hace await sin
// catch), así que llega a process.on('unhandledRejection') con el stack
// entero. Eso es ruido, pero peor: el reproductor queda en un estado zombi
// que falla para siempre.
//
// La recuperación es simple: si el error es de sesión perdida, destruir el
// reproductor. /play crea uno nuevo contra la sesión viva, y el job de 24/7
// lo revive solo en el próximo ciclo.

const { safeDestroyPlayer } = require('../utils/playerUtils');

/**
 * ¿El rechazo es "la sesión de Lavalink ya no existe para este player"?
 *
 * Se reconoce por la forma del RestError de shoukaku (visto en producción):
 *   { name: 'RestError', status: 404, error: 'Not Found',
 *     path: '/v4/sessions/<id>/players/<guildId>', message: 'Session not found' }
 *
 * @param {unknown} reason
 * @returns {boolean}
 */
function isLavalinkSessionError(reason) {
    if (!reason || typeof reason !== 'object') return false;

    const message = String(reason.message || '');
    const path = String(reason.path || '');

    // Señal fuerte: el path del player en la API de Lavalink.
    if (reason.status === 404 && /\/players\/\d+/.test(path)) return true;

    // Fallback por mensaje, por si shoukaku cambia el shape del error.
    return /session not found/i.test(message);
}

/** Guild id del player al que apunta el error, si se puede extraer. */
function guildIdFromError(reason) {
    const match = String(reason?.path || '').match(/\/players\/(\d+)/);
    return match ? match[1] : null;
}

/**
 * Destruye el reproductor zombi (si existe) para que se pueda recrear.
 *
 * @param {import('discord.js').Client} client
 * @param {unknown} reason
 * @returns {Promise<{ guildId: string|null, destroyed: boolean }>}
 */
async function recoverFromLavalinkSessionLoss(client, reason) {
    const guildId = guildIdFromError(reason);
    const player = guildId ? client.music?.players?.get(guildId) : null;

    if (!player) return { guildId, destroyed: false };

    await safeDestroyPlayer(player);
    return { guildId, destroyed: true };
}

module.exports = { isLavalinkSessionError, guildIdFromError, recoverFromLavalinkSessionLoss };
