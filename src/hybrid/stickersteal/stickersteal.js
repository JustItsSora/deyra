// src/hybrid/stickersteal/stickersteal.js
// Copia al servidor actual un sticker enviado en este canal (o en un mensaje
// concreto). Antes solo miraba los últimos 20 mensajes del canal; con
// `mensaje` se puede apuntar a un mensaje puntual por ID o link.
//
// Permisos: quien ejecuta necesita Gestionar Emojis y Stickers (el builder lo
// exige para slash y el dispatcher para prefijo), y el BOT también lo necesita
// para crear el sticker: si falta, el error de la API es un 50013 opaco, así
// que se prefiere un mensaje claro.

const { SlashCommandBuilder, PermissionFlagsBits, PermissionsBitField } = require('discord.js');
const { reply, getUserId } = require('../../lib/reply');
const { hasPermission, botHasPermission } = require('../../lib/permissions');
const { successPanel, errorPanel } = require('../../lib/panel');

/** Saca el ID de mensaje de un link de Discord o de un ID pelado. */
function parseMessageId(raw) {
    if (!raw) return null;
    const trimmed = String(raw).trim();
    if (/^\d{17,20}$/.test(trimmed)) return trimmed;
    const fromLink = trimmed.match(/\/channels\/\d+\/(\d+)\/(\d{17,20})/);
    return fromLink ? fromLink[2] : null;
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stickersteal')
        .setDescription('Copia al servidor un sticker de este canal (o de un mensaje concreto)')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageEmojisAndStickers)
        .addStringOption(o => o.setName('mensaje').setDescription('ID o link del mensaje con el sticker (opcional)').setRequired(false))
        .addStringOption(o => o.setName('nombre').setDescription('Nombre para el nuevo sticker (opcional)').setRequired(false)),

    name: 'stickersteal',
    aliases: ['robarsticker'],
    category: 'configuración',
    cooldownMs: 3000,

    async execute(ctx, args = []) {
        const executorId = getUserId(ctx);
        const executor = ctx.guild.members.cache.get(executorId) || await ctx.guild.members.fetch(executorId).catch(() => null);
        if (!hasPermission(executor, PermissionsBitField.Flags.ManageEmojisAndStickers)) {
            return reply(ctx, { ...errorPanel('Sin permisos', 'Necesitas el permiso **Gestionar Emojis y Stickers**.'), ephemeral: true });
        }

        if (!(await botHasPermission(ctx.guild, PermissionsBitField.Flags.ManageEmojisAndStickers))) {
            return reply(ctx, { ...errorPanel('Sin permisos', 'Yo (el bot) también necesito el permiso **Gestionar Emojis y Stickers** en este servidor.'), ephemeral: true });
        }

        // Mensaje objetivo: el indicado o, si no, los últimos 20 del canal.
        const rawMessage = ctx.options?.getString?.('mensaje') || args[0] || null;
        const messageId = parseMessageId(rawMessage);

        let sticker;
        if (messageId) {
            const target = await ctx.channel.messages.fetch(messageId).catch(() => null);
            sticker = target?.stickers.first();
            if (!sticker) {
                return reply(ctx, { ...errorPanel('No encontrado', 'Ese mensaje no existe en este canal o no tiene un sticker.'), ephemeral: true });
            }
        } else {
            const messages = await ctx.channel.messages.fetch({ limit: 20 });
            const withSticker = [...messages.values()].find(m => m.stickers.size > 0);
            sticker = withSticker?.stickers.first();
            if (!sticker) {
                return reply(ctx, { ...errorPanel('No encontrado', 'No encontré ningún sticker en los últimos 20 mensajes de este canal. Probá con `mensaje`: ID o link del mensaje.'), ephemeral: true });
            }
        }

        // Por prefijo: d!stickersteal [mensajeId|link] [nombre]
        // Si el primer argumento no es un ID/link, se toma como nombre.
        const nameArg = messageId ? args[1] : args[0];
        const customName = (ctx.options?.getString?.('nombre') || nameArg || sticker.name).slice(0, 30);

        try {
            const created = await ctx.guild.stickers.create({
                file: sticker.url,
                name: customName,
                tags: sticker.tags || 'emoji',
                description: sticker.description || undefined,
            });
            return reply(ctx, successPanel('Sticker copiado', `Se añadió el sticker **${created.name}** al servidor.`));
        } catch (err) {
            console.error('[stickersteal] Error:', err);
            return reply(ctx, {
                ...errorPanel('Error', 'No pude copiar ese sticker. Puede que el servidor no tenga cupos libres de stickers o que el formato no sea compatible.'),
                ephemeral: true,
            });
        }
    },
};
