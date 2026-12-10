// src/lib/helpView.js
// Construye la vista de /help.
//
// Requisitos queparition解決 este panel:
//   · 500+ comandos: tiene que paginar, no volcar 219 nombres en un bloque.
//   · Cada comando con su descripción real (la que el usuario ya ve en el
//     autocompletado de Discord), no solo el nombre.
//   · Que se pueda saltar directo a una categoría sin pasar por el menú.
//   · Que el color del panel siga a la categoría, igual que el resto del bot.
//
// La lista se arma con columnas de ancho fijo dentro de un bloque de código:
// Discord dibuja el texto normal en fuente proporcional, así que "alinear con
// espacios" fuera de un ``` no funciona. Dentro sí.

const {
    ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize,
    ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, MessageFlags,
} = require('discord.js');
const theme = require('./ui/theme');
const text = require('./ui/text');
const config = require('../config');
const { emoji } = require('./emojis');

const CATEGORY_LABELS = theme.CATEGORY_LABELS;

// Emoji DISEÑADO (Application Emoji) por categoría. Si la app todavía no subió
// ese emoji, emoji() devuelve el unicode de reemplazo y se ve igual que antes.
const CATEGORY_EMOJI_KEYS = {
    'música': 'MUSIC',
    'moderación': 'SHIELD',
    'tickets': 'SUPPORT',
    'diversión': 'WAVE',
    'owner': 'CROWN',
};

/** Emoji de la categoría: el diseñado si existe, si no el unicode de la label. */
function categoryEmoji(category) {
    const key = CATEGORY_EMOJI_KEYS[category];
    if (key) return emoji(key);
    return (CATEGORY_LABELS[category] || '').trim().split(/\s+/)[0] || '📁';
}

/** Label de la categoría sin el emoji adelante (el emoji va aparte). */
function categoryLabel(category) {
    const raw = CATEGORY_LABELS[category] || category;
    return raw.replace(/^\S+\s+/, '') || raw;
}

const COMMANDS_PER_PAGE = 9;

function categorySelectRow(categories, selected) {
    const menu = new StringSelectMenuBuilder()
        .setCustomId('help_category')
        .setPlaceholder('📂 Ver otra categoría')
        .addOptions(categories.slice(0, 25).map((cat) => ({
            label: categoryLabel(cat),
            value: cat,
            emoji: categoryEmoji(cat),
            default: cat === selected,
        })));

    return new ActionRowBuilder().addComponents(menu);
}

function paginationRow(category, page, totalPages) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`help_page_${category}_${page - 1}`).setLabel('◀').setStyle(ButtonStyle.Secondary).setDisabled(page <= 0),
        new ButtonBuilder().setCustomId(`help_page_${category}_${page}`).setLabel(`${page + 1}/${totalPages}`).setStyle(ButtonStyle.Secondary).setDisabled(true),
        new ButtonBuilder().setCustomId(`help_page_${category}_${page + 1}`).setLabel('▶').setStyle(ButtonStyle.Secondary).setDisabled(page >= totalPages - 1),
    );
}

/**
 * Filas "comando → descripción" en bloque monoespaciado.
 * Compartido por las páginas de categoría y las de búsqueda.
 * @param {any[]} pageCommands
 * @returns {string}
 */
function renderCommandRows(pageCommands) {
    // Dos columnas: comando a la izquierda, descripción a la derecha.
    // El ancho de la columna izquierda se calcula con el nombre más largo
    // de la página, no con un número fijo, así no queda ni un hueco
    // enorme ni un nombre cortado.
    const nameW = Math.max(
        ...pageCommands.map(c => text.width(`/${c.data.name}`.replace('\u200b', ''))),
    );
    const descMax = Math.max(18, 44 - nameW);

    const rows = pageCommands.map((cmd) => {
        const name = text.pad(text.truncate(`/${cmd.data.name}`, nameW), nameW);
        const desc = text.truncate(cmd.data.description || 'Sin descripción.', descMax);
        return `${name}  ${desc}`;
    });

    return text.code(rows.join('\n'));
}

/**
 * Arma la página de una categoría.
 * @param {Record<string, any[]>} byCategory
 * @param {string[]} categories
 * @param {string} category
 * @param {number} [page]
 * @param {{query?: string}} [ctx]
 * @returns {{components: ContainerBuilder[], flags: number}}
 */
function buildCategoryPage(byCategory, categories, category, page = 0, { query } = {}) {
    const commands = (byCategory[category] || [])
        .slice()
        .sort((a, b) => a.data.name.localeCompare(b.data.name));

    const totalPages = Math.max(1, Math.ceil(commands.length / COMMANDS_PER_PAGE));
    const safePage = Math.min(Math.max(page, 0), totalPages - 1);
    const start = safePage * COMMANDS_PER_PAGE;
    const pageCommands = commands.slice(start, start + COMMANDS_PER_PAGE);

    const label = CATEGORY_LABELS[category] || category;
    const accent = theme.accentFor({ category });
    const container = new ContainerBuilder().setAccentColor(accent);

    container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`## ${categoryEmoji(category)} ${categoryLabel(category)}`),
    );
    container.addSeparatorComponents(
        new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
    );

    if (!pageCommands.length) {
        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent('No hay comandos en esta categoría todavía.'),
        );
    } else {
        container.addTextDisplayComponents(new TextDisplayBuilder().setContent(renderCommandRows(pageCommands)));

        // Los comandos que son solo prefijo (no entran en el registro de slash
        // por el límite de Discord) se marcan, porque si no el usuario tipea
        // "/comando" en Discord y no le aparece nada.
        const prefixOnly = pageCommands.filter(c => c.__prefixOnly);
        if (prefixOnly.length) {
            container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
                `-# ${prefixOnly.length} de esta página usan solo prefijo: \`${config.PREFIX}${prefixOnly[0].data.name}\`` +
                `${prefixOnly.length > 1 ? ` (y ${prefixOnly.length - 1} más)` : ''}. Discord limita cuántos slash commands se pueden registrar.`,
            ));
        }
    }

    container.addSeparatorComponents(
        new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
    );
    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `-# ${commands.length} comandos en esta categoría · ${safePage * COMMANDS_PER_PAGE + 1}-${Math.min(start + COMMANDS_PER_PAGE, commands.length)} de ${commands.length}`,
    ));

    if (totalPages > 1) {
        container.addActionRowComponents(paginationRow(category, safePage, totalPages));
    }
    container.addActionRowComponents(categorySelectRow(categories, category));

    return { components: [container], flags: MessageFlags.IsComponentsV2 };
}

// ── Búsqueda ───────────────────────────────────────────────────────────────

/** Normaliza para comparar: minúsculas y sin acentos ("música" = "musica"). */
function normalize(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

/**
 * Busca comandos por nombre, alias o descripción, con puntaje para que el
 * nombre exacto salga primero y las coincidencias en la descripción al final.
 *
 * @param {Iterable<any>} commands
 * @param {string} query
 * @returns {any[]} comandos ordenados por relevancia
 */
function searchCommands(commands, query) {
    const q = normalize(query).trim();
    if (!q) return [];

    const scored = [];
    for (const cmd of commands) {
        const name = normalize(cmd.data.name);
        const desc = normalize(cmd.data.description || '');
        const aliases = (cmd.aliases || []).map(normalize);

        let score = 0;
        if (name === q) score = 100;
        else if (aliases.includes(q)) score = 90;
        else if (name.startsWith(q)) score = 80;
        else if (name.includes(q)) score = 60;
        else if (aliases.some(a => a.startsWith(q))) score = 50;
        else if (aliases.some(a => a.includes(q))) score = 40;
        else if (desc.includes(q)) score = 20;

        if (score) scored.push({ cmd, score });
    }

    return scored
        .sort((a, b) => b.score - a.score || a.cmd.data.name.localeCompare(b.cmd.data.name))
        .map(s => s.cmd);
}

function searchPaginationRow(query, page, totalPages) {
    // customId: help_search_<página>_<query codificada>. La query se recorta
    // porque un customId no puede pasar de 100 caracteres.
    const q = encodeURIComponent(query).slice(0, 60);
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`help_search_${page - 1}_${q}`).setLabel('◀').setStyle(ButtonStyle.Secondary).setDisabled(page <= 0),
        new ButtonBuilder().setCustomId(`help_search_${page}_${q}`).setLabel(`${page + 1}/${totalPages}`).setStyle(ButtonStyle.Secondary).setDisabled(true),
        new ButtonBuilder().setCustomId(`help_search_${page + 1}_${q}`).setLabel('▶').setStyle(ButtonStyle.Secondary).setDisabled(page >= totalPages - 1),
    );
}

/**
 * Página de resultados de búsqueda.
 * @param {any[]} results comandos ya ordenados por relevancia
 * @param {string} query
 * @param {number} [page]
 * @param {{categories?: string[]}} [opts]
 * @returns {{components: ContainerBuilder[], flags: number}}
 */
function buildSearchPage(results, query, page = 0, { categories } = {}) {
    const totalPages = Math.max(1, Math.ceil(results.length / COMMANDS_PER_PAGE));
    const safePage = Math.min(Math.max(page, 0), totalPages - 1);
    const start = safePage * COMMANDS_PER_PAGE;
    const pageCommands = results.slice(start, start + COMMANDS_PER_PAGE);

    const container = new ContainerBuilder().setAccentColor(theme.accentFor({ category: 'utilidad' }));

    container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`## 🔎 Búsqueda: «${text.truncate(query, 40)}»`),
    );
    container.addSeparatorComponents(
        new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
    );

    if (!pageCommands.length) {
        container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
            'No encontré comandos que coincidan.\nProbá con otra palabra, o elegí una categoría en el menú de abajo.',
        ));
    } else {
        container.addTextDisplayComponents(new TextDisplayBuilder().setContent(renderCommandRows(pageCommands)));
    }

    container.addSeparatorComponents(
        new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
    );
    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        results.length
            ? `-# ${results.length} resultado${results.length === 1 ? '' : 's'} · ${start + 1}-${Math.min(start + COMMANDS_PER_PAGE, results.length)} de ${results.length}`
            : '-# 0 resultados',
    ));

    if (totalPages > 1) {
        container.addActionRowComponents(searchPaginationRow(query, safePage, totalPages));
    }
    if (categories?.length) {
        container.addActionRowComponents(categorySelectRow(categories, null));
    }

    return { components: [container], flags: MessageFlags.IsComponentsV2 };
}

module.exports = {
    CATEGORY_LABELS, buildCategoryPage, buildSearchPage, searchCommands,
    categoryEmoji, categoryLabel, COMMANDS_PER_PAGE,
};
