// src/lib/cooldown.js
// Cooldown en memoria por (comando, usuario). Suficiente para una sola instancia del bot.
// Para multi-instancia, cambiar el Map interno por Redis manteniendo la misma API.

const cooldowns = new Map(); // key: `${command}:${userId}` -> timestamp de expiración

// Sin tope, el Map crece para siempre: una entrada por cada (comando, usuario)
// que lo usó alguna vez, y nunca se borra. En un host con 256MB de RAM eso es
// una fuga lenta pero real. Al pasar el tope se barren las entradas vencidas y,
// si todavía sobra, se descartan las más viejas (las de inserción más antigua):
// lo peor que puede pasar es que un usuario salte un cooldown una vez.
const MAX_ENTRIES = 10_000;

function sweep(now) {
    if (cooldowns.size <= MAX_ENTRIES) return;

    for (const [key, expiresAt] of cooldowns) {
        if (expiresAt <= now) cooldowns.delete(key);
    }

    // Si después de barrer vencidas todavía sobra, se tiran las más viejas.
    for (const key of cooldowns.keys()) {
        if (cooldowns.size <= MAX_ENTRIES) break;
        cooldowns.delete(key);
    }
}

/**
 * @param {string} command - nombre del comando
 * @param {string} userId
 * @param {number} durationMs
 * @returns {number} milisegundos restantes (0 si no hay cooldown activo)
 */
function check(command, userId, durationMs) {
    const key = `${command}:${userId}`;
    const expiresAt = cooldowns.get(key);
    const now = Date.now();

    if (expiresAt && expiresAt > now) {
        return expiresAt - now;
    }

    sweep(now);
    cooldowns.set(key, now + durationMs);
    return 0;
}

/** Limpia un cooldown manualmente (p.ej. si el comando falló y no debería contar). */
function reset(command, userId) {
    cooldowns.delete(`${command}:${userId}`);
}

module.exports = { check, reset };
