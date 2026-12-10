const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { reply } = require('../../lib/reply');
const { infoPanel } = require('../../lib/panel');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('invite')
        .setDescription('Obtén el enlace de invitación de Deyra'),

    name: 'invite',
    // Puede usarse en DM y en grupos (ver registerCommands: contexts).
    allowDm: true,
    aliases: ['invitar'],
    category: 'utilidad',
    cooldownMs: 3000,

    async execute(ctx) {
        const client = ctx.client;
        const permissions = PermissionFlagsBits.Administrator;

        // Instalación en un servidor: agrega el bot (scope bot).
        const guildUrl = `https://discord.com/api/oauth2/authorize?client_id=${client.user.id}&permissions=${permissions}&scope=bot%20applications.commands`;

        // Instalación de usuario: comandos en DMs y grupos SIN agregar el bot a
        // ningún servidor (integration_type=1, sin scope bot).
        const userUrl = `https://discord.com/api/oauth2/authorize?client_id=${client.user.id}&scope=applications.commands&integration_type=1`;

        return reply(ctx, infoPanel('🔗 Invita a Deyra', [
            `**A un servidor:** [Añadir Deyra a tu servidor](${guildUrl})`,
            `**A tu cuenta (DMs y grupos):** [Instalar Deyra en mi cuenta](${userUrl})`,
            '',
            'Si al invitar desde el perfil del bot no entra en el servidor, revisá en el Developer Portal que esté activado **Public Bot** y que el **Install Link** apunte a la instalación en servidores.',
        ].join('\n')));
    },
};
