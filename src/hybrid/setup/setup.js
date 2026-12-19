// src/hybrid/setup/setup.js
const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, PermissionsBitField } = require('discord.js');
const { reply, getUserId } = require('../../lib/reply');
const { isOwner } = require('../../lib/permissions');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setup')
        .setDescription('[Owner] Limpia el servidor y configura Silent Maid con roles y permisos exactos')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    name: 'setup',
    category: 'owner',

    async execute(ctx) {
        if (!isOwner(getUserId(ctx))) return reply(ctx, { content: 'No.', ephemeral: true });

        const guild = ctx.guild;

        // 1. Limpieza total de canales y categorías existentes
        const fetchedChannels = await guild.channels.fetch();
        for (const [id, channel] of fetchedChannels) {
            await channel.delete().catch(() => {});
        }

        // 2. Creación de roles aesthetics (símbolos puros)
        const roleSymbols = ['✦', '✧', '★', '✪'];
        const createdRoles = {};
        for (const name of roleSymbols) {
            const role = await guild.roles.create({
                name,
                reason: 'Silent Maid - Aesthetic Role'
            }).catch(() => null);
            if (role) createdRoles[name] = role;
        }

        // 3. Definición de estructura y permisos en cascada (Categoría + Overwrites)
        const everyoneRole = guild.roles.everyone;

        const structure = [
            {
                name: '· important',
                readOnly: true,
                channels: ['· welcome', '· avisos', '· natal', '· ticket']
            },
            {
                name: '· interaction',
                readOnly: false,
                channels: ['· chat', '· cmd', '· coin', '· mudae', '· rankcall']
            },
            {
                name: '· utility',
                readOnly: true,
                channels: ['· cursores', '· wallpapers', '· clean', '· live-optimizer', '· otimização-w10', '· otimização-w11']
            },
            {
                name: '· valorant',
                readOnly: true,
                channels: ['· config', '· sensi', '· crosshair', '· outfits']
            },
            {
                name: '· discord',
                readOnly: true,
                channels: ['· pfp', '· plugins', '· badges', '· usernames']
            }
        ];

        for (const catData of structure) {
            // Overwrites explícitos para @everyone según si es de solo lectura o interactivo
            const overwrites = [];
            
            if (catData.readOnly) {
                overwrites.push({
                    id: everyoneRole.id,
                    deny: [
                        PermissionsBitField.Flags.SendMessages,
                        PermissionsBitField.Flags.AddReactions
                    ],
                    allow: [
                        PermissionsBitField.Flags.ViewChannel,
                        PermissionsBitField.Flags.ReadMessageHistory
                    ]
                });
            } else {
                overwrites.push({
                    id: everyoneRole.id,
                    allow: [
                        PermissionsBitField.Flags.ViewChannel,
                        PermissionsBitField.Flags.SendMessages,
                        PermissionsBitField.Flags.ReadMessageHistory
                    ]
                });
            }

            // Crear la categoría con sus overwrites
            const category = await guild.channels.create({
                name: catData.name,
                type: ChannelType.GuildCategory,
                permissionOverwrites: overwrites
            });

            // Crear los canales hijos (por defecto heredan los overwrites de la categoría, pero los explicitamos también para asegurar la vista avanzada)
            for (const chName of catData.channels) {
                await guild.channels.create({
                    name: chName,
                    type: ChannelType.GuildText,
                    parent: category.id,
                    permissionOverwrites: overwrites
                });
            }
        }

        return reply(ctx, 'Servidor configurado correctamente con roles y permisos aplicados.');
    }
};
