// src/hybrid/setup/setup.js
const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, MessageFlags, PermissionsBitField } = require('discord.js');
const { reply, isSlash, getUserId } = require('../../lib/reply');
const { errorPanel, buildPanel } = require('../../lib/panel');
const { isOwner } = require('../../lib/permissions');
const { emoji } = require('../../lib/emojis');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setup')
        .setDescription('[Owner] Reconfigura el servidor desde cero')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    name: 'setup',
    category: 'owner',

    async execute(ctx) {
        if (!isOwner(getUserId(ctx))) return reply(ctx, { content: 'No.', ephemeral: true });

        const guild = ctx.guild;
        const botMember = guild.members.me;

        // 1. Limpieza total (canales y categorías)
        const channels = await guild.channels.fetch();
        for (const [id, channel] of channels) {
            await channel.delete().catch(() => {});
        }

        // 2. Roles (Aesthetic symbols)
        const roleNames = ['✦', '✧', '★', '✪'];
        for (const name of roleNames) {
            await guild.roles.create({ name, reason: 'Setup Silent Maid' }).catch(() => {});
        }

        // 3. Estructura con permisos explícitos
        const everyone = guild.roles.everyone;
        const structure = [
            { name: '· important', readOnly: true, channels: ['· welcome', '· avisos', '· natal', '· ticket'] },
            { name: '· interaction', readOnly: false, channels: ['· chat', '· cmd', '· coin', '· mudae', '· rankcall'] },
            { name: '· utility', readOnly: true, channels: ['· cursores', '· wallpapers', '· clean', '· live-optimizer', '· otimização-w10', '· otimização-w11'] },
            { name: '· valorant', readOnly: true, channels: ['· config', '· sensi', '· crosshair', '· outfits'] },
            { name: '· discord', readOnly: true, channels: ['· pfp', '· plugins', '· badges', '· usernames'] }
        ];

        for (const cat of structure) {
            const overwrites = cat.readOnly ? [
                { id: everyone.id, deny: [PermissionsBitField.Flags.SendMessages], allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.ReadMessageHistory] }
            ] : [];

            const category = await guild.channels.create({
                name: cat.name,
                type: ChannelType.GuildCategory,
                permissionOverwrites: overwrites
            });

            for (const chName of cat.channels) {
                await guild.channels.create({
                    name: chName,
                    type: ChannelType.GuildText,
                    parent: category.id,
                    permissionOverwrites: overwrites
                });
            }
        }

        return reply(ctx, 'Servidor configurado.');
    }
};
