import Link from 'next/link';
import { ChevronRight, ShieldAlert, ServerCrash, Wand2, UserRoundPlus } from 'lucide-react';
import { getSession } from '@/lib/auth';
import { getAdministeredGuilds } from '@/lib/guilds';
import { inviteUrl, guildIconUrl, userInstallUrl } from '@/lib/discord';
import GuildIcon from '@/components/GuildIcon';
import EmptyState from '@/components/EmptyState';
import PageHead from '@/components/PageHead';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Mis servidores' };

export default async function DashboardHome() {
  const session = await getSession();
  const result = await getAdministeredGuilds();

  if (result.status === 'bot-offline') {
    return (
      <main className="content" style={{ paddingTop: 48 }}>
        <EmptyState icon={ServerCrash} portrait title="El bot no responde ahora mismo">
          <p>El panel habla con Deyra para leer y guardar la configuración. Comprueba que el bot esté encendido y vuelve a intentarlo.</p>
          <div style={{ marginTop: 8 }}><Link className="btn btn-ghost btn-sm" href="/dashboard">Reintentar</Link></div>
        </EmptyState>
      </main>
    );
  }

  const guilds = result.status === 'ok' ? result.guilds : [];
  const present = guilds.filter((g) => g.botPresent);
  const missing = guilds.filter((g) => !g.botPresent);
  const userInstall = userInstallUrl();

  return (
    <main className="content" style={{ paddingTop: 28 }}>
      <PageHead
        title={`Hola, ${session?.username ?? 'tú'}`}
        description="Elige un servidor para ver y editar su configuración. Solo aparecen los servidores donde tienes permisos de gestión y Deyra está presente."
        status={result.status === 'ok' ? 'online' : 'offline'}
      />

      {present.length > 0 ? (
        <div className="guild-grid">
          {present.map((g) => (
            <Link key={g.id} href={`/dashboard/${g.id}`} className="guild-card" aria-label={`Abrir configuración de ${g.name}`}>
              <GuildIcon name={g.name} iconUrl={guildIconUrl(g)} size={56} />
              <span style={{ minWidth: 0 }}>
                <span className="gname" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.name}</span>
                <span className="grole">{g.owner ? 'Dueño' : 'Administrador'} · configurar <ChevronRight size={13} aria-hidden="true" /></span>
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState icon={ShieldAlert} title="Ningún servidor listo todavía">
          <p>Deyra no está en ninguno de los servidores que administras, o aún no tiene acceso. Añádela y vuelve aquí.</p>
        </EmptyState>
      )}

      {missing.length > 0 && (
        <section className="section-block" aria-label="Servidores sin el bot">
          <h2>Puedes añadir Deyra aquí</h2>
          <div className="guild-grid" style={{ marginTop: 10 }}>
            {missing.map((g) => {
              const invite = inviteUrl(g.id);
              return (
                <div key={g.id} className="guild-card is-static">
                  <GuildIcon name={g.name} iconUrl={guildIconUrl(g)} size={56} />
                  <span style={{ minWidth: 0, flex: 1 }}>
                    <span className="gname" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.name}</span>
                    {invite && (
                      <a className="grole text-accent" href={invite} target="_blank" rel="noreferrer">
                        <Wand2 size={13} aria-hidden="true" /> Invitar a Deyra
                      </a>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {userInstall && (
        <section className="section-block" aria-label="Instalar en mi cuenta">
          <h2>¿Quieres usar Deyra en tus DMs y grupos?</h2>
          <p style={{ marginTop: 6 }}>
            Instálala en tu cuenta y sus comandos aparecerán también en el DM con el bot y en los grupos donde estés.
            No hace falta invitar el bot a ningún servidor.
          </p>
          <a className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} href={userInstall} target="_blank" rel="noreferrer">
            <UserRoundPlus size={13} aria-hidden="true" /> Instalar en mi cuenta
          </a>
        </section>
      )}
    </main>
  );
}
