import { CajaVista, MarcoVista } from '@/compartido/componentes/vistas'
import { TarjetaCatalogo, TarjetaDestacado, type DatosDeTarjeta } from '@/compartido/componentes/tarjetas'

// Solo existe con `pnpm dev`: next.config.ts la deja fuera de lo publicado. La usa `pnpm probar:tarjetas`.
const producto = (descuento: DatosDeTarjeta['descuento'], precioCentavos = 12495): DatosDeTarjeta => ({
  nombre: 'MSI Pro MP251',
  descripcion: 'Monitor IPS de 24.5", 1080p a 100 Hz, con bocinas integradas.',
  precioCentavos,
  descuento,
  color: 'rosa',
  puesto: 2,
  foto: { src: '/ejemplo/mp251-1200.webp', ancho: 1200, alto: 942 },
})
const casos = {
  sin: producto(null),
  con: producto({ centavos: 1500, fin: null }),
  largo: producto({ centavos: 100000, fin: null }, 499995),
}

export default function Muestra() {
  return (
    <main style={{ background: 'var(--claro)' }}>
      {Object.entries(casos).map(([caso, p]) => (
        <section key={caso}>
          <div data-medir={`destacado-${caso}`} style={{ height: '100svh', minHeight: 600 }}>
            <TarjetaDestacado producto={p} ahora={0} />
          </div>
          {/* Como la rejilla de la página: cuatro columnas, o dos hasta 1180 px. */}
          <style>{`.rejilla{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:minmax(440px,auto);gap:16px;padding:0 max(4.4vw,18px)}
@media(max-width:1180px){.rejilla{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:auto}}@media(max-width:860px){.rejilla{gap:10px}}`}</style>
          <div className="rejilla" data-medir={`catalogo-${caso}`}>
            <TarjetaCatalogo producto={p} ahora={0} />
          </div>
          <div data-medir={`vista-destacado-${caso}`} style={{ width: 633.6 }}>
            <MarcoVista de="destacado">
              <TarjetaDestacado producto={p} ahora={0} modo="vista" />
            </MarcoVista>
          </div>
          <div data-medir={`vista-catalogo-${caso}`} style={{ width: 237.24 }}>
            <MarcoVista de="catalogo">
              <TarjetaCatalogo producto={p} ahora={0} modo="vista" />
            </MarcoVista>
          </div>
        </section>
      ))}
      <div style={{ width: 420 }}>
        <CajaVista foto={casos.sin.foto!.src} nombre={casos.sin.nombre} anchoCaja={36} />
      </div>
    </main>
  )
}
