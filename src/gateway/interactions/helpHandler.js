// src/gateway/interactions/helpHandler.js
// Botones, modal y selector de /help. Toda la lógica de armado vive en
// helpView.js; este archivo solo enruta el customId y actualiza el mensaje.

const { buildCategoryPage, buildSearchPage, searchCommands } = require('../../lib/helpView');
const ui = require('../../lib/ui');
const {
    MessageFlags, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder,
} = require('discord.js');

function collectByCategory(client) {
    const byCategory = {};
    for (const command of client.commands.values()) {
        const cat = command.category || 'utilidad';
        if (!byCategory[cat]) byCategory[cat] = [];
        byCategory[cat].push(command);
    }
    return byCategory;
}

function unknownCategory(interaction) {
    return interaction.reply({
        ...ui.empty('Categoría desconocida', 'Esa categoría ya no existe.'),
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    }).catch(() => {});
}

module.exports = {
    async handle(interaction) {
        const client = interaction.client;

        // Botón "Buscar comando": abre un modal con el campo de texto.
        if (interaction.isButton() && interaction.customId === 'help_search_open') {
            const modal = new ModalBuilder()
                .setCustomId('help_search_modal')
                .setTitle('Buscar comando')
                .addComponents(
                    new ActionRowBuilder().addComponents(
                        new TextInputBuilder()
                            .setCustomId('help_search_query')
                            .setLabel('Nombre, alias o palabra de la descripción')
                            .setPlaceholder('ej: música, ping, ticket…')
                            .setMaxLength(80)
                            .setRequired(true)
                            .setStyle(TextInputStyle.Short),
                    ),
                );
            return interaction.showModal(modal).catch(() => {});
        }

        // Resultado del modal: se responde con la página de búsqueda.
        if (interaction.isModalSubmit() && interaction.customId === 'help_search_modal') {
            const query = interaction.fields.getTextInputValue('help_search_query') || '';
            const results = searchCommands(client.commands.values(), query);
            return interaction.reply(buildSearchPage(results, query, 0)).catch(() => {});
        }

        // Selector de categoría (menú desplegable).
        if (interaction.isStringSelectMenu() && interaction.customId === 'help_category') {
            const byCategory = collectByCategory(client);
            const categories = Object.keys(byCategory).sort();
            const selected = interaction.values[0];

            if (!byCategory[selected]) return unknownCategory(interaction);

            return interaction.update(buildCategoryPage(byCategory, categories, selected, 0)).catch(() => {});
        }

        // Botones de paginación: help_page_<categoría>_<página>
        if (interaction.isButton() && interaction.customId.startsWith('help_page_')) {
            const rest = interaction.customId.replace('help_page_', '');
            const lastUnderscore = rest.lastIndexOf('_');
            const category = rest.slice(0, lastUnderscore);
            const page = Math.max(0, parseInt(rest.slice(lastUnderscore + 1), 10) || 0);

            const byCategory = collectByCategory(client);
            const categories = Object.keys(byCategory).sort();

            if (!byCategory[category]) return unknownCategory(interaction);

            return interaction.update(buildCategoryPage(byCategory, categories, category, page)).catch(() => {});
        }

        // Botones de paginación de búsqueda: help_search_<página>_<query>
        // (va después de help_search_open, que también empieza igual).
        if (interaction.isButton() && interaction.customId.startsWith('help_search_')) {
            const rest = interaction.customId.slice('help_search_'.length);
            const firstUnderscore = rest.indexOf('_');
            const page = Math.max(0, parseInt(firstUnderscore === -1 ? rest : rest.slice(0, firstUnderscore), 10) || 0);

            let query = '';
            try {
                query = decodeURIComponent(firstUnderscore === -1 ? '' : rest.slice(firstUnderscore + 1));
            } catch {
                query = '';
            }

            const byCategory = collectByCategory(client);
            const categories = Object.keys(byCategory).sort();
            const results = searchCommands(client.commands.values(), query);

            return interaction.update(buildSearchPage(results, query, page, { categories })).catch(() => {});
        }
    },
};
