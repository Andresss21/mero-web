'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { faltaParaPublicar } from '@/compartido/funciones/falta-para-publicar'
import type { ProductoDelPanel } from '@/compartido/tipos/panel'
import { rotarProductos } from '@/entradas/panel/productos'
import { Boton } from '../basicos/boton'
import { Alerta, Mensaje } from '../basicos/mensaje'
import { BarraDeAccion, Pantalla } from '../basicos/pantalla'
import { alternar } from '../estado/alternar'
import { conConflicto } from '../estado/con-conflicto'
import { enumerar } from '../estado/contar'
import { useBorrador } from '../estado/use-borrador'
import { useGuardar } from '../estado/use-guardar'
import { usePanel } from '../marco/panel'
import { useFiltro } from '../negocio/filtro'
import { ListaDeProductos } from '../negocio/productos'
import css from './rotar.module.css'
import { estaMarcado, rotacion, SIN_MARCAR } from './rotacion'
import { VistaDeRotacion } from './vista-de-rotacion'

/** `salen` llegan marcados: los que Métricas propone sacar. */
export function Rotar({ salen: propuestos }: { salen: string[] }) {
  const { datos } = usePanel()
  const { valor: marcados, cambiar, reiniciar } = useBorrador({ ...SIN_MARCAR, salen: propuestos })
  const { guardar, ocupado, falla } = useGuardar(rotarProductos)
  const { pasan, campos } = useFiltro(datos.productos)
  const [viendo, setViendo] = useState(false)
  const router = useRouter()

  const { salen, entran, puestosLibres, categorias } = rotacion(marcados, datos)
  const cambian = [...salen, ...entran]
  const vacias = categorias.filter((c) => !c.productos.length).map((c) => c.nombre)

  const aplicar = () =>
    guardar(
      cambian.map(({ id, version, enCatalogo }) => ({ id, version, enCatalogo: !enCatalogo })),
      () => {
        reiniciar()
        router.push('/panel')
      },
    )

  const fila = (p: ProductoDelPanel) => {
    const falta = faltaParaPublicar({ tieneFoto: p.foto !== null, precioCentavos: p.precioCentavos })
    if (!p.enCatalogo && falta.length)
      return { detalle: `Falta: ${falta.join(', ')}`, etiqueta: 'Completar', ruta: `/panel/producto/${p.id}` }
    const marcado = estaMarcado(marcados, p)
    const lado = p.enCatalogo ? 'salen' : 'entran'
    return {
      etiqueta: marcado ? (p.enCatalogo ? 'Sale' : 'Entra') : undefined,
      escogido: marcado && (p.enCatalogo ? ('rosa' as const) : ('azul' as const)),
      alEscoger: ocupado ? undefined : () => cambiar({ [lado]: alternar(marcados[lado], p.id) }),
    }
  }

  return (
    <Pantalla
      titulo="Rotar el catálogo"
      pie={
        <BarraDeAccion
          texto={cambian.length ? `Salen ${salen.length}, entran ${entran.length}` : 'Sin cambios marcados'}
          nota={
            <>
              {puestosLibres.length > 0 && (
                <Mensaje tono="nota">
                  {puestosLibres.length === 1 ? 'Queda libre el puesto' : 'Quedan libres los puestos'}{' '}
                  {enumerar(puestosLibres.map(String))} de la portada.
                </Mensaje>
              )}
              {vacias.length > 0 && (
                <Mensaje tono="nota">
                  {enumerar(vacias)} {vacias.length === 1 ? 'queda' : 'quedan'} sin productos.
                </Mensaje>
              )}
              <Alerta>{conConflicto(falla)}</Alerta>
            </>
          }
        >
          <Boton variante="secundario" disabled={!cambian.length} onClick={() => setViendo(true)}>
            Ver cómo queda
          </Boton>
          <Boton disabled={!cambian.length} ocupado={ocupado && 'Aplicando…'} onClick={aplicar}>
            Aplicar rotación
          </Boton>
        </BarraDeAccion>
      }
    >
      <div className={css.intro}>
        <p>Se marca lo que cambia de lado. Nada cambia en la página hasta aplicar la rotación.</p>
        {campos}
      </div>
      <div className={css.lados}>
        <section>
          <h2>En catálogo</h2>
          <ListaDeProductos
            productos={pasan.filter((p) => p.enCatalogo)}
            vacia="Ningún producto por mostrar."
            fila={fila}
          />
        </section>
        <section>
          <h2>Fuera</h2>
          <ListaDeProductos
            productos={pasan.filter((p) => !p.enCatalogo)}
            vacia="Ningún producto por mostrar."
            fila={fila}
          />
        </section>
      </div>
      {viendo && <VistaDeRotacion categorias={categorias} alCerrar={() => setViendo(false)} />}
    </Pantalla>
  )
}
