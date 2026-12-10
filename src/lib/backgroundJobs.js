// src/lib/backgroundJobs.js
// Jobs periódicos iniciados desde clientReady. Cada uno se ejecuta con guard
// contra solapamiento (isRunning) por si una corrida tarda más que el intervalo.

const cron = require('node-cron');
const { Op } = require('sequelize');
const { Reminder, Giveaway, Birthday, GuildConfig, HoneypotConfig } = require('../data/models');

const { rotateHoneypotChannel } = require('./honeypot');
const { infoPanel } = require('./panel');
const { pickWinners } = require('./giveawayUtils');

function start(client) {
    startReminderJob(client);
    startGiveawayJob(client);
    startBirthdayJob(client);
    startHoneypotRotationJob(client);
    console.log('[jobs] Background jobs iniciados (recordatorios cada 30s, giveaways cada 15s, cumpleaños diario a las 09:00, rotación de honeypot cada 5 min).');

    // El job de 24/7 vive en el módulo de música y se registra solo si hay
    // nodos de Lavalink configurados (musicManager devuelve null si no hay).
    // Vive acá y no en client.js para que todos los timers periódicos del bot
    // se inicien en el mismo lugar.
    try {
        require('../music/lib/musicJobs').startMusicJobs(client);
    } catch (err) {
        console.error('[jobs] No se pudo iniciar el job de música:', err.message);
    }
}

function startReminderJob(client) {
    let running = false;
    setInterval(async () => {
        if (running) return;
        running = true;
        try {
            const due = await Reminder.findAll({
                where: { sent: false, remindAt: { [Op.lte]: new Date() } },
                limit: 25,
            });

            for (const reminder of due) {
                try {
                    const channel = await client.channels.fetch(reminder.channelId).catch(() => null);
                    if (channel) {
                        await channel.send({
                            content: `<@${reminder.userId}>`,
                            ...infoPanel('⏰ Recordatorio', reminder.content),
                        }).catch(() => {});
                    }
                } finally {
                    reminder.sent = true;
                    await reminder.save();
                }
            }
        } catch (err) {
            console.error('[jobs] Error en reminder job:', err);
        } finally {
            running = false;
        }
    }, 30_000);
}

function startGiveawayJob(client) {
    let running = false;
    setInterval(async () => {
        if (running) return;
        running = true;
        try {
            const due = await Giveaway.findAll({
                where: { ended: false, endsAt: { [Op.lte]: new Date() } },
                limit: 10,
            });

            for (const giveaway of due) {
                await endGiveaway(client, giveaway).catch(err =>
                    console.error(`[jobs] Error finalizando giveaway ${giveaway.id}:`, err));
            }
        } catch (err) {
            console.error('[jobs] Error en giveaway job:', err);
        } finally {
            running = false;
        }
    }, 15_000);
}

async function endGiveaway(client, giveaway) {
    // La columna es TEXT con JSON: una fila corrupta hacía que JSON.parse
    // tirara, el giveaway quedara sin terminar y el job lo reintentara cada
    // 15 segundos para siempre. Con el parseo protegido, un sorteo dañado
    // termina igual (sin participantes válidos) en vez de quedar en bucle.
    let entrants = [];
    try {
        const parsed = JSON.parse(giveaway.entrants || '[]');
        if (Array.isArray(parsed)) entrants = parsed;
    } catch {
        console.error(`[jobs] Giveaway ${giveaway.id} tenía "entrants" corrupto; se finaliza sin participantes válidos.`);
    }
    const winners = pickWinners(entrants, giveaway.winnerCount);

    giveaway.ended = true;
    giveaway.winners = JSON.stringify(winners);
    await giveaway.save();

    const channel = await client.channels.fetch(giveaway.channelId).catch(() => null);
    if (!channel) return;

    const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);

    if (winners.length === 0) {
        if (message) await message.reply(`No hubo suficientes participantes para el sorteo de **${giveaway.prize}**.`).catch(() => {});
        return;
    }

    const mentions = winners.map(id => `<@${id}>`).join(', ');
    await channel.send({
        content: mentions,
        ...infoPanel('🎉 ¡Sorteo finalizado!', `Ganador(es) de **${giveaway.prize}**: ${mentions}`),
    }).catch(() => {});
}

function localParts(tz, now) {
    try {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: tz || 'UTC',
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', hourCycle: 'h23',
        }).formatToParts(now);
        const out = {};
        for (const p of parts) out[p.type] = p.value;
        return out;
    } catch {
        return null;
    }
}

// Cumpleaños: corren cada hora (minuto 0). Para cada servidor con canal de
// cumpleaños, la celebración ocurre cuando en SU zona horaria son las 09:00
// locales (el servidor puede estar en cualquier parte del mundo; antes usaba
// la hora local del proceso que hospeda el bot).
function startBirthdayJob(client) {
    cron.schedule('0 * * * *', async () => {
        try {
            const now = new Date();
            const configs = await GuildConfig.findAll({ where: { birthdayChannelId: { [Op.ne]: null } } }).catch(() => []);

            // Para cada guild, ¿es ya su 09:00 local y qué fecha es allá?
            const due = [];
            for (const cfg of configs) {
                const parts = localParts(cfg.timezone, now);
                if (!parts) continue;
                if (Number(parts.hour) !== 9) continue;
                due.push({ guildId: cfg.guildId, year: Number(parts.year), month: Number(parts.month), day: Number(parts.day), birthdayChannelId: cfg.birthdayChannelId });
            }
            if (due.length === 0) return;

            for (const entry of due) {
                try {
                    const birthdays = await Birthday.findAll({
                        where: { guildId: entry.guildId, day: entry.day, month: entry.month },
                    });
                    if (!birthdays.length) continue;

                    const channel = await client.channels.fetch(entry.birthdayChannelId).catch(() => null);
                    if (!channel) continue;

                    for (const bday of birthdays) {
                        if (bday.lastCelebratedYear === entry.year) continue;
                        try {
                            await channel.send({
                                content: `<@${bday.userId}>`,
                                ...infoPanel('🎂 ¡Feliz cumpleaños!', `¡Todos a felicitar a <@${bday.userId}> en su día especial!`),
                            }).catch(() => {});
                            bday.lastCelebratedYear = entry.year;
                            await bday.save();
                        } catch (err) {
                            console.error(`[jobs] Error celebrando cumpleaños de ${bday.userId}:`, err);
                        }
                    }
                } catch (err) {
                    console.error(`[jobs] Error celebrando cumpleaños en ${entry.guildId}:`, err);
                }
            }
        } catch (err) {
            console.error('[jobs] Error en birthday job:', err);
        }
    });
}

// Rotación del nombre de los canales señuelo: cada hora revisa qué guilds
// tienen la rotación activada y renombrar los que hayan cumplido el plazo.
function startHoneypotRotationJob(client) {
    let running = false;
    setInterval(async () => {
        if (running) return;
        running = true;
        try {
            const { Op } = require('sequelize');
            const due = await HoneypotConfig.findAll({
                where: { enabled: true, rotationMinutes: { [Op.gt]: 0 }, channelId: { [Op.ne]: null } },
            });

            for (const row of due) {
                try {
                    const last = row.lastRotationAt ? new Date(row.lastRotationAt).getTime() : 0;
                    if (Date.now() - last < row.rotationMinutes * 60 * 1000) continue;

                    const guild = client.guilds.cache.get(row.guildId);
                    if (!guild) continue;

                    const name = await rotateHoneypotChannel(guild, row.channelId);
                    if (name) {
                        row.lastRotationAt = new Date();
                        await row.save().catch(() => {});
                        console.log(`[honeypot] Canal rotado a «${name}» en ${guild.name} (${guild.id}).`);
                    }
                } catch (err) {
                    console.error(`[jobs] Error rotando honeypot en ${row.guildId}:`, err.message);
                }
            }
        } catch (err) {
            console.error('[jobs] Error en honeypot rotation job:', err);
        } finally {
            running = false;
        }
    }, 5 * 60 * 1000);
}

module.exports = { start };
