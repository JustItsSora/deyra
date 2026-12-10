import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Política de privacidad' };

// Texto base de privacidad: enumera qué datos trata el bot y el panel, dónde
// viven y cómo se borran. No reemplaza una revisión legal profesional.
export default function PrivacidadPage() {
  return (
    <main className="content" style={{ maxWidth: 860, margin: '0 auto', paddingTop: 48 }}>
      <article>
        <span className="kicker">Legal</span>
        <h1>Política de privacidad</h1>
        <p className="micro"><span>Última actualización: diciembre de 2026</span></p>

        <h2>1. Quién trata tus datos</h2>
        <p>
          Deyra es un bot de Discord operado de forma independiente. Esta política explica qué datos usa
          el bot y el panel web, para qué, dónde se guardan y cómo pedir su eliminación.
        </p>

        <h2>2. Datos que guarda el bot</h2>
        <p>Solo lo necesario para que las funciones que configurás funcionen:</p>
        <ul>
          <li><b>IDs de Discord</b> (servidor, canales, roles y usuarios) para guardar la configuración de cada servidor.</li>
          <li><b>Configuración del servidor</b>: automod, honeypot, anti-nuke, bienvenidas, autorole, tickets, niveles, música y registros.</li>
          <li><b>Datos de uso dentro del servidor</b>: advertencias, niveles y XP, monedas e inventario, tickets y sus transcripciones si están activados, recordatorios, cumpleaños y estado AFK.</li>
          <li><b>Contenido de mensajes</b> procesado para ejecutar comandos y para el automod (que puede registrar en tus canales de logs la infracción detectada).</li>
        </ul>
        <p>
          El bot <b>no lee tus mensajes directos a otras personas</b>: Discord no le da acceso a esas conversaciones.
          En DMs solo ve los mensajes que te enviás con el propio bot.
        </p>

        <h2>3. El panel web</h2>
        <p>
          El panel inicia sesión con el OAuth de Discord (<code>identify</code> y <code>guilds</code>): recibe tu
          nombre, avatar e ID, y la lista de servidores donde estás (con tus permisos allí). El token de acceso de
          Discord vive en una <b>cookie de sesión cifrada, httpOnly</b>, y no se guarda en la base de datos del bot.
          El panel nunca lee tus mensajes.
        </p>

        <h2>4. Con quién se comparte</h2>
        <p>
          No vendemos ni alquilamos datos. Para algunas funciones puntuales (reproducir música, generar imágenes o
          consultar APIs públicas) se envía a esos proveedores solo lo necesario para cumplir el pedido (por
          ejemplo, el texto que buscás o el título de la canción).
        </p>

        <h2>5. Dónde se guardan</h2>
        <p>
          En la base de datos SQLite de la instancia donde corre el bot. El acceso está limitado al operador y a
          la API interna protegida por clave que usa el panel.
        </p>

        <h2>6. Retención y eliminación</h2>
        <p>
          La configuración se conserva mientras el bot siga en el servidor. Podés borrar datos con los comandos
          de configuración o pedir la eliminación completa contactando al operador. Al sacar el bot del servidor
          dejás de enviar datos nuevos, aunque la configuración guardada permanece hasta que se elimine.
        </p>

        <h2>7. Seguridad</h2>
        <p>
          El acceso al panel requiere permisos de administración del servidor y se valida en cada petición. Ningún
          sistema es perfecto; si encontrás un problema de seguridad, reportalo en el repositorio del proyecto.
        </p>

        <h2>8. Menores</h2>
        <p>
          El servicio no está dirigido a menores por debajo de la edad mínima que exige Discord. Si creés que un
          menor usó el servicio sin autorización, contactá al operador para eliminarlo.
        </p>

        <h2>9. Tus derechos</h2>
        <p>
          Podés pedir acceso, corrección o eliminación de los datos asociados a tu ID de Discord. Para eso, abrí un
          issue en <a href="https://github.com/JustItsSora/deyra" target="_blank" rel="noreferrer">github.com/JustItsSora/deyra</a>.
        </p>

        <h2>10. Cambios</h2>
        <p>
          Si esta política cambia, la versión nueva se publica en esta misma página con su fecha de actualización.
        </p>

        <p className="micro" style={{ marginTop: 24 }}>
          <Link href="/">Volver al inicio</Link> · <Link href="/terminos">Términos de servicio</Link>
        </p>
      </article>
    </main>
  );
}
