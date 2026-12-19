// src/hybrid/setup/setup.js
const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, MessageFlags } = require('discord.js');
const { reply, isSlash, getUserId } = require('../../lib/reply');
const { errorPanel, buildPanel } = require('../../lib/panel');
const { isOwner } = require('../../lib/permissions');
const { emoji } = require('../../lib/emojis');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setup')
        .setDescription('[Owner] Limpia el servidor y configura automáticamente Silent Maid')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(sub =>
            sub.setName('silentmaid')
               .setDescription('Borra todos los canales/categorías actuales y crea la estructura aesthetic limpia de Silent Maid')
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

        if (!guild.members.me.permissions.has(PermissionFlagsBits.ManageChannels) || !guild.members.me.permissions.has(PermissionFlagsBits.ManageRoles)) {
            return reply(ctx, { ...errorPanel('Faltan permisos', 'Necesito los permisos **Gestionar Canales** y **Gestionar Roles** para realizar el setup.'), ephemeral: true });
        }

        if (isSlashCmd) {
            await ctx.deferReply({ flags: MessageFlags.Ephemeral });
        } else {
            await ctx.reply('⏳ Limpiando servidor y configurando la estructura aesthetic de **Silent Maid**...');
        }

        try {
            // 1. Borrar todos los canales y categorías existentes en el servidor
            const channels = await guild.channels.fetch();
            for (const [, channel] of channels) {
                await channel.delete().catch(() => {});
            }

            // 2. Roles aesthetics (símbolo y nombre limpio)
            const rolesData = [
                { name: '✦', color: 0xFFFFFF, hoist: true },
                { name: '✧', color: 0xCCCCCC, hoist: true },
                { name: '★', color: 0x5865F2, hoist: true },
                { name: '✪', color: 0x999999, hoist: true }
            ];

            for (const rData of rolesData) {
                let role = guild.roles.cache.find(r => r.name === rData.name);
                if (!role) {
                    await guild.roles.create({
                        name: rData.name,
                        color: rData.color,
                        hoist: rData.hoist,
                        reason: 'Silent Maid Setup - Aesthetic Roles'
                    }).catch(() => {});
                }
            }

            const everyoneRole = guild.roles.everyone;

            // 3. Estructura exacta basada en tus capturas de referencia (con guiones limpios y permisos de solo lectura)
            const structure = [
                {
                    name: '· important',
                    type: ChannelType.GuildCategory,
                    readOnly: true,
                    channels: [
                        { name: '· welcome', type: ChannelType.GuildText },
                        { name: '· avisos', type: ChannelType.GuildText },
                        { name: '· natal', type: ChannelType.GuildText },
                        { name: '· ticket', type: ChannelType.GuildText }
                    ]
                },
                {
                    name: '· interaction',
                    type: ChannelType.GuildCategory,
                    readOnly: false,
                    channels: [
                        { name: '· chat', type: ChannelType.GuildText },
                        { name: '· cmd', type: ChannelType.GuildText },
                        { name: '· coin', type: ChannelType.GuildText },
                        { name: '· mudae', type: ChannelType.GuildText },
                        { name: '· rankcall', type: ChannelType.GuildText }
                    ]
                },
                {
                    name: '· utility',
                    type: ChannelType.GuildCategory,
                    readOnly: true,
                    channels: [
                        { name: '· cursores', type: ChannelType.GuildText },
                        { name: '· wallpapers', type: ChannelType.GuildText },
                        { name: '· clean', type: ChannelType.GuildText },
                        { name: '· live-optimizer', type: ChannelType.GuildText },
                        { name: '· otimização-w10', type: ChannelType.GuildText },
                        { name: '· otimização-w11', type: ChannelType.GuildText }
                    ]
                },
                {
                    name: '· valorant',
                    type: ChannelType.GuildCategory,
                    readOnly: true,
                    channels: [
                        { name: '· config', type: ChannelType.GuildText },
                        { name: '· sensi', type: ChannelType.GuildText },
                        { name: '· crosshair', type: ChannelType.GuildText },
                        { name: '· outfits', type: ChannelType.GuildText }
                    ]
                },
                {
                    name: '· discord',
                    type: ChannelType.GuildCategory,
                    readOnly: true,
                    channels: [
                        { name: '· pfp', type: ChannelType.GuildText },
                        { name: '· plugins', type: ChannelType.GuildText },
                        { name: '· badges', type: ChannelType.GuildText },
                        { name: '· usernames', type: ChannelType.GuildText }
                    ]
                }
            ];

            for (const catData of structure) {
                const overwrites = catData.readOnly ? [
                    { id: everyoneRole.id, deny: [PermissionFlagsBits.SendMessages], allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory] }
                ] : [];

                const category = await guild.channels.create({
                    name: catData.name,
                    type: ChannelType.GuildCategory,
                    permissionOverwrites: overwrites
                });

                for (const chData of catData.channels) {
                    await guild.channels.create({
                        name: chData.name,
                        type: chData.type,
                        parent: category.id,
                        permissionOverwrites: overwrites
                    });
                }
            }

            const panel = buildPanel({
                title: `${emoji('YES')} Silent Maid Rehecho con Éxito`,
                description: 'Se limpió todo el servidor anterior y se creó la estructura aesthetic limpia con permisos de solo lectura configurados.',
                tone: 'success'
            });

            return reply(ctx, panel);
        } catch (err) {
            console.error('[setup silentmaid] Error:', err);
            return reply(ctx, { ...errorPanel('Error en Setup', `Ocurrió un error al recrear: ${err.message}`), ephemeral: true });
        }
    }
};
