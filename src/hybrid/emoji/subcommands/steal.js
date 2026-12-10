// src/hybrid/emoji/subcommands/steal.js
// Copia un emoji de OTRO servidor (donde el bot esté presente) al servidor
// donde se ejecuta el comando.
//
// El emoji se identifica por su mención (<:nombre:id> / <a:nombre:id>) o por su
// ID numérico. Discord no tiene un endpoint "emoji por ID" global: solo se
// puede resolver si el bot comparte servidor con ese emoji, así que si no está
// en cache se avisa claramente en vez de fallar con un error genérico.

const { PermissionsBitField } = require('discord.js');
const { reply, isSlash } = require('../../../lib/reply');
const { successPanel, errorPanel } = require('../../../lib/panel');
const { botHasPermission } = require('../../../lib/permissions');

module.exports = {
    async execute(ctx) {
        if (!isSlash(ctx)) return reply(ctx, 'Usa el slash command: `/emoji steal`.');

        const raw = String(ctx.options.getString('emoji') || '').trim();
        const mention = raw.match(/<(a?):([^:]+):(\d{17,20})>/);
        const bareId = raw.match(/^\d{17,20}$/) ? raw : null;
        const emojiId = mention ? mention[3] : bareId;

        if (!emojiId) {
            return reply(ctx, {
                ...errorPanel('Emoji inválido', 'Pegá un emoji personalizado (se ve como `<:nombre:id>`) o su ID numérico.'),
                ephemeral: true,
            });
        }

        // client.emojis junta los emojis de todos los servidores del bot.
        const source = ctx.client.emojis.cache.get(emojiId);
        if (!source) {
            return reply(ctx, {
                ...errorPanel('No encontrado', 'No conozco ese emoji: el bot tiene que estar en el servidor donde existe.'),
                ephemeral: true,
            });
        }

        // El que ejecuta ya fue validado por el dispatcher (ManageEmojisAndStickers),
        // pero el BOT también necesita el permiso en este servidor para crearlo.
        if (!(await botHasPermission(ctx.guild, PermissionsBitField.Flags.ManageEmojisAndStickers))) {
            return reply(ctx, {
                ...errorPanel('Sin permisos', 'Necesito el permiso **Gestionar Emojis y Stickers** en este servidor para poder crear el emoji.'),
                ephemeral: true,
            });
        }

        const name = (ctx.options.getString('nombre') || source.name)
            .replace(/\s+/g, '_')
            .slice(0, 32);

        try {
            const created = await ctx.guild.emojis.create({ attachment: source.imageURL(), name });
            return reply(ctx, successPanel('Emoji copiado', `Se añadió ${created} como \`:${created.name}:\`.`));
        } catch (err) {
            console.error('[emoji steal] Error:', err);
            return reply(ctx, {
                ...errorPanel('Error', 'No pude copiar ese emoji. Puede que ya exista uno con ese nombre o que el servidor no tenga cupos libres.'),
                ephemeral: true,
            });
        }
    },
};
