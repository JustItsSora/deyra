// src/lib/safeJson.js
//
// JSON.parse protegido para columnas TEXT de la base de datos.
//
// Las columnas JSON (inventory, entrants, winners, roleRewards…) las escribe
// el propio bot con JSON.stringify, así que en teoría siempre son válidas.
// Pero una escritura a medias, una migración vieja o una edición manual dejan
// la fila corrupta, y un JSON.parse pelado hace que el comando falle SIEMPRE
// para ese usuario/servidor, sin forma de recuperarse.
//
// Con esto, un dato roto se trata como "vacío" y el comando sigue funcionando.

/**
 * @param {unknown} raw valor de la columna (string JSON, null, o ya parseado)
 * @param {any} fallback valor a devolver si no se puede parsear
 * @returns {any}
 */
function parseJson(raw, fallback) {
    if (raw === null || raw === undefined || raw === '') return fallback;
    if (typeof raw !== 'string') return raw; // ya viene como objeto/array
    try {
        const value = JSON.parse(raw);
        return value === null ? fallback : value;
    } catch {
        return fallback;
    }
}

module.exports = { parseJson };
