const { SlashCommandBuilder } = require('discord.js');
const { reply, isSlash, getUserId } = require('../../lib/reply');
const { successPanel, warningPanel } = require('../../lib/panel');
const { Afk } = require('../../data/models');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('afk')
        .setDescription('Marca tu estado como AFK')
        .addStringOption(o => o.setName('razon').setDescription('Razón de tu ausencia').setRequired(false)),

    name: 'afk',
    aliases: [],
    category: 'utilidad',
    cooldownMs: 3000,

    async execute(ctx, args = []) {
        // El estado AFK se guarda por servidor: en DM no hay guild y
        // ctx.guild.id explotaba con un TypeError.
        if (!ctx.guild) {
            return reply(ctx, {
                ...warningPanel('Solo en servidores', 'El estado AFK se guarda por servidor, así que no funciona por mensaje directo.'),
                ephemeral: true,
            });
        }

        const reason = isSlash(ctx) ? (ctx.options.getString('razon') || 'AFK') : (args.join(' ') || 'AFK');
        const userId = getUserId(ctx);

        await Afk.upsert({ guildId: ctx.guild.id, userId, reason, mentionCount: 0 });

        return reply(ctx, successPanel('Estado AFK activado', `Te marqué como AFK: **${reason}**`));
    },
};
