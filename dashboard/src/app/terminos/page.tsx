import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Términos de servicio' };

// Texto base de términos: describe el servicio real (bot + panel) sin
// prometer más de lo que hace. No reemplaza una revisión legal profesional.
export default function TerminosPage() {
  return (
    <main className="content" style={{ maxWidth: 860, margin: '0 auto', paddingTop: 48 }}>
      <article>
        <span className="kicker">Legal</span>
        <h1>Términos de servicio</h1>
        <p className="micro"><span>Última actualización: diciembre de 2026</span></p>

        <h2>1. El servicio</h2>
        <p>
          Deyra es un bot de Discord y un panel web para configurarlo. El uso es gratuito.
          Al invitar el bot o usar el panel aceptás estos términos y también los
          <a href="https://discord.com/terms" target="_blank" rel="noreferrer"> Términos de servicio</a> y las
          <a href="https://discord.com/guidelines" target="_blank" rel="noreferrer"> Políticas de la comunidad</a> de Discord.
        </p>

        <h2>2. Requisitos</h2>
        <p>
          Necesitás una cuenta de Discord válida y tener la edad mínima que exige Discord (13 años, o la que
          corresponda en tu país). Para usar el panel necesitás además permisos de administración o de gestión
          sobre el servidor que querés configurar.
        </p>

        <h2>3. Uso aceptable</h2>
        <p>No uses Deyra para:</p>
        <ul>
          <li>Hostigar, amenazar, discriminar o acosar a otras personas.</li>
          <li>Organizar raids, spam o ataques contra otros servidores o usuarios.</li>
          <li>Intentar vulnerar, sobrecargar o interferir con el bot, el panel o la infraestructura donde corren.</li>
          <li>Automatizar acciones que violen los términos de Discord o la ley aplicable.</li>
        </ul>
        <p>
          Podemos limitar o retirar el acceso al servicio si detectamos un abuso que afecte al bot u a otras personas.
        </p>

        <h2>4. El panel</h2>
        <p>
          El panel se autentica con el OAuth de Discord y solo muestra los servidores donde tenés permisos de
          gestión y donde el bot está presente. Los cambios que guardás se aplican al bot de tu servidor.
        </p>

        <h2>5. Disponibilidad y cambios</h2>
        <p>
          El servicio se ofrece «tal cual» y «según disponibilidad». Puede tener interrupciones, funciones que
          cambian o desaparecen, y no garantizamos que esté siempre disponible o libre de errores. Podemos
          modificar o discontinuar el servicio en cualquier momento.
        </p>

        <h2>6. Propiedad</h2>
        <p>
          El nombre, el diseño y los emojis de Deyra pertenecen a sus autores. El código del bot se distribuye bajo
          licencia MIT. Discord es una marca de Discord Inc.: Deyra no está afiliada ni respaldada por Discord.
        </p>

        <h2>7. Limitación de responsabilidad</h2>
        <p>
          En la máxima medida permitida por la ley, no somos responsables por daños indirectos, incidentales o
          consecuentes derivados del uso del servicio, incluida la pérdida de datos o de configuración. El uso del
          bot y del panel es responsabilidad de quien los usa.
        </p>

        <h2>8. Cambios a estos términos</h2>
        <p>
          Podemos actualizar estos términos. La versión vigente es siempre la publicada en esta página, con su
          fecha de actualización.
        </p>

        <h2>9. Contacto</h2>
        <p>
          Para consultas sobre estos términos, abrí un issue en el repositorio del proyecto:
          <a href="https://github.com/JustItsSora/deyra" target="_blank" rel="noreferrer"> github.com/JustItsSora/deyra</a>.
        </p>

        <p className="micro" style={{ marginTop: 24 }}>
          <Link href="/">Volver al inicio</Link> · <Link href="/privacidad">Política de privacidad</Link>
        </p>
      </article>
    </main>
  );
}
