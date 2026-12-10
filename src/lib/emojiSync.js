// src/lib/emojiSync.js
//
// Sincroniza los Application Emojis al arrancar.
//
// Por qué existe: emojiCache.json se genera con `npm run emojis:upload` y está
// gitignoreado, así que cada host tiene el suyo. Si el catálogo gana un emoji
// nuevo (como el de música diseñado), un host con cache viejo nunca lo sube:
// el comando de arranque del hosting solo corre el script si el archivo NO
// existe. Resultado: el bot sigue mostrando el emoji unicode de reemplazo para
// siempre aunque se despliegue código nuevo.
//
// Qué hace: si el cache no conoce alguna clave del catálogo, corre el script en
// segundo plano (idempotente: solo sube lo que falta) y recarga el cache al
// terminar, sin reiniciar el bot. Si falla (sin red, token inválido), el bot
// arranca igual y sigue usando los unicode de reemplazo.

const { spawn } = require('child_process');
const path = require('path');
const emojis = require('./emojis');
const { CATALOG } = require('../../scripts/emojiCatalog');

const ROOT = path.join(__dirname, '..', '..');
const SCRIPT = path.join(ROOT, 'scripts', 'uploadEmojis.js');
const TIMEOUT_MS = 2 * 60 * 1000;

let running = false;

function syncEmojisInBackground() {
    if (running) return;

    const entries = [...new Map(CATALOG.map(e => [e.key, e])).values()];
    const missing = emojis.missing(entries.map(e => e.key));
    const stale = emojis.stale(entries);
    const pending = [...new Set([...missing, ...stale])];
    if (pending.length === 0) return;

    running = true;
    console.log(`[emojis] Faltan o están desactualizados ${pending.length} emoji(s) en el cache (${pending.join(', ')}). Sincronizando en segundo plano...`);

    const child = spawn(process.execPath, [SCRIPT], {
        cwd: ROOT,
        env: process.env,
        stdio: ['ignore', 'pipe', 'pipe'],
    });

    // La salida del script ya viene con su propio prefijo [emojis].
    child.stdout.on('data', (chunk) => process.stdout.write(String(chunk)));
    child.stderr.on('data', (chunk) => process.stderr.write(String(chunk)));

    const timer = setTimeout(() => {
        console.warn('[emojis] La sincronización tardó demasiado; se cancela (el bot sigue con los emojis actuales).');
        child.kill();
    }, TIMEOUT_MS);
    timer.unref?.();

    child.on('exit', (code) => {
        clearTimeout(timer);
        running = false;
        if (code === 0) {
            emojis.reload();
            console.log('[emojis] Cache recargado: los emojis nuevos ya están disponibles sin reiniciar.');
        } else {
            console.warn(`[emojis] La sincronización terminó con código ${code}; se mantienen los emojis actuales.`);
        }
    });

    child.on('error', (err) => {
        clearTimeout(timer);
        running = false;
        console.error('[emojis] No se pudo iniciar la sincronización:', err.message);
    });
}

module.exports = { syncEmojisInBackground };
