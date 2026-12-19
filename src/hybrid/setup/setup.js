// src/hybrid/setup/setup.js
const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, MessageFlags } = require('discord.js');
const { reply, isSlash, getUserId } = require('../../lib/reply');
const { successPanel, errorPanel, buildPanel } = require('../../lib/panel');
const { isOwner } = require('../../lib/permissions');
const { emoji } = require('../../lib/emojis');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setup')
        .setDescription('[Owner] Configura automáticamente el servidor Silent Maid (roles, canales y permisos)')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(sub =>
            sub.setName('silentmaid')
               .setDescription('Crea toda la estructura de canales y roles aesthetics para Silent Maid')
        ),

    name: 'setup',
    aliases: ['configurarservidor'],
    category: 'owner',

    async execute(ctx, args = []) {
        const userId = getUserId(ctx);
        if (!isOwner(userId)) {
            return reply(ctx, { ...errorPanel('Sin permisos', 'Este comando es exclusivo para el dueño del bot.'), ephemeral: true });
        }

        const isSlashCmd = isSlash(ctx);
        const sub = isSlashCmd ? ctx.options.getSubcommand() : (args[0]?.toLowerCase() || 'silentmaid');

        if (sub !== 'silentmaid') {
            return reply(ctx, { ...errorPanel('Uso incorrecto', 'Usa `/setup silentmaid`.'), ephemeral: true });
        }

        const guild = ctx.guild;
        if (!guild) {
            return reply(ctx, { ...errorPanel('Error', 'Este comando solo se puede usar en un servidor.'), ephemeral: true });
        }

        // Check bot permissions
        if (!guild.members.me.permissions.has(PermissionFlagsBits.ManageChannels) || !guild.members.me.permissions.has(PermissionFlagsBits.ManageRoles)) {
            return reply(ctx, { ...errorPanel('Faltan permisos', 'Necesito los permisos **Gestionar Canales** y **Gestionar Roles** para realizar el setup.'), ephemeral: true });
        }

        if (isSlashCmd) {
            await ctx.deferReply({ flags: MessageFlags.Ephemeral });
        } else {
            await ctx.reply('⏳ Iniciando configuración automática de **Silent Maid**...');
        }

        try {
            // 1. Create Aesthetic Roles
            const rolesData = [
                { name: '✦ Owner', color: 0xFFFFFF, hoist: true },
                { name: '✧ Admin', color: 0xCCCCCC, hoist: true },
                { name: '★ Bots', color: 0x5865F2, hoist: true },
                { name: '✪ Member', color: 0x999999, hoist: true }
            ];

            const createdRoles = {};
            for (const rData of rolesData) {
                let role = guild.roles.cache.find(r => r.name === rData.name);
                if (!role) {
                    role = await guild.roles.create({
                        name: rData.name,
                        color: rData.color,
                        hoist: rData.hoist,
                        reason: 'Silent Maid Setup - Aesthetic Roles'
                    });
                }
                createdRoles[rData.name] = role;
            }

            const everyoneRole = guild.roles.everyone;

            // 2. Categories & Channels Structure
            const structure = [
                {
                    name: '· important',
                    type: ChannelType.GuildCategory,
                    permissionOverwrites: [
                        { id: everyoneRole.id, deny: [PermissionFlagsBits.SendMessages], allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory] }
                    ],
                    channels: [
                        { name: '📌 · welcome', type: ChannelType.GuildText },
                        { name: '📢 · avisos', type: ChannelType.GuildText },
                        { name: '🎄 · natal', type: ChannelType.GuildText },
                        { name: '🎟️ · ticket', type: ChannelType.GuildText }
                    ]
                },
                {
                    name: '· interaction',
                    type: ChannelType.GuildCategory,
                    permissionOverwrites: [],
                    channels: [
                        { name: '💬 · chat', type: ChannelType.GuildText },
                        { name: '🛠️ · cmd', type: ChannelType.GuildText },
                        { name: '🪙 · coin', type: ChannelType.GuildText },
                        { name: '🖼️ · mudae', type: ChannelType.GuildText },
                        { name: '⭐ · rankcall', type: ChannelType.GuildText }
                    ]
                },
                {
                    name: '· utility',
                    type: ChannelType.GuildCategory,
                    permissionOverwrites: [
                        { id: everyoneRole.id, deny: [PermissionFlagsBits.SendMessages], allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory] }
                    ],
                    channels: [
                        { name: '🖱️ · cursores', type: ChannelType.GuildText },
                        { name: '🖼️ · wallpapers', type: ChannelType.GuildText },
                        { name: '🧹 · clean', type: ChannelType.GuildText },
                        { name: '⚡ · live-optimizer', type: ChannelType.GuildText },
                        { name: '⚡ · otimização-w10', type: ChannelType.GuildText },
                        { name: '⚡ · otimização-w11', type: ChannelType.GuildText }
                    ]
                },
                {
                    name: '· valorant',
                    type: ChannelType.GuildCategory,
                    permissionOverwrites: [
                        { id: everyoneRole.id, deny: [PermissionFlagsBits.SendMessages], allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory] }
                    ],
                    channels: [
                        { name: '⌨️ · config', type: ChannelType.GuildText },
                        { name: '🖱️ · sensi', type: ChannelType.GuildText },
                        { name: '🎯 · crosshair', type: ChannelType.GuildText },
                        { name: '👔 · outfits', type: ChannelType.GuildText }
                    ]
                },
                {
                    name: '· discord',
                    type: ChannelType.GuildCategory,
                    permissionOverwrites: [
                        { id: everyoneRole.id, deny: [PermissionFlagsBits.SendMessages], allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory] }
                    ],
                    channels: [
                        { name: '🖼️ · pfp', type: ChannelType.GuildText },
                        { name: '⚙️ · plugins', type: ChannelType.GuildText },
                        { name: '🏆 · badges', type: ChannelType.GuildText },
                        { name: '🔄 · usernames', type: ChannelType.GuildText }
                    ]
                }
            ];

            for (const catData of structure) {
                const category = await guild.channels.create({
                    name: catData.name,
                    type: ChannelType.GuildCategory,
                    permissionOverwrites: catData.permissionOverwrites
                });

                for (const chData of catData.channels) {
                    await guild.channels.create({
                        name: chData.name,
                        type: chData.type,
                        parent: category.id,
                        permissionOverwrites: catData.permissionOverwrites
                    });
                }
            }

            const panel = buildPanel({
                title: `${emoji('YES')} Silent Maid Configurado`,
                description: 'Se ha completado exitosamente la creación de roles aesthetics, categorías y canales con sus permisos configurados (incluyendo canales de utilidad y valorant de solo lectura para miembros).',
                tone: 'success'
            });

            return reply(ctx, panel);
        } catch (err) {
            console.error('[setup silentmaid] Error:', err);
            return reply(ctx, { ...errorPanel('Error en Setup', `Ocurrió un error al crear la estructura: ${err.message}`), ephemeral: true });
        }
    }
};
