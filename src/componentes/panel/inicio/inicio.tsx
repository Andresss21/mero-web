'use client'
import Link from 'next/link'
import { precioVigente } from '@/compartido/funciones/precio-vigente'
import type { ProductoDelPanel } from '@/compartido/tipos/panel'
import { contar } from '../estado/contar'
import { usePanel } from '../marco/panel'
import css from './inicio.module.css'

/** Las primeras que quepan: el resto se corta en la orilla. */
const Fotos = ({ productos }: { productos: ProductoDelPanel[] }) => (
  <span className={css.fotos}>
    {productos
      .flatMap((p) => (p.foto ? [{ id: p.id, ruta: p.foto.chica }] : []))
      .slice(0, 5)
      .map((f) => (
        // eslint-disable-next-line @next/next/no-img-element -- ya viene en dos tamaños y en WebP
        <img key={f.id} src={f.ruta} width={74} height={62} alt="" />
      ))}
  </span>
)

/** Una tarjeta por tarea. */
export function Inicio() {
  const { datos, ahora, puede } = usePanel()
  const dentro = datos.productos.filter((p) => p.enCatalogo)
  const fuera = datos.productos.filter((p) => !p.enCatalogo)
  const enPortada = datos.portada.flatMap((id) => datos.productos.find((p) => p.id === id) ?? [])
  const rebajados = dentro.filter(
    (p) => precioVigente(p.precioCentavos ?? 0, p.descuento, ahora).descuentoCentavos !== null,
  )
  return (
    <div className={css.inicio}>
      <h1>¿Qué cambia hoy en la página?</h1>
      {/* eslint-disable-next-line @next/next/no-img-element -- archivo fijo, ya en su tamaño */}
      <img className={css.gato} src="/panel/gato-inicio.webp" width={400} height={295} alt="" />
      <div className={css.tareas}>
        {puede('catalogo:escribir') && (
          <Link className={`${css.tarea} ${css.oscura}`} href="/panel/producto/nuevo">
            <span className={css.nombre}>Agregar un producto</span>
            <span>Foto, datos, precio y lugar</span>
          </Link>
        )}
        {puede('catalogo:escribir') && (
          <Link className={css.tarea} href="/panel/rotar">
            <span className={css.nombre}>Rotar el catálogo</span>
            <Fotos productos={fuera} />
            <span>
              {dentro.length} en catálogo, {fuera.length} fuera
            </span>
          </Link>
        )}
        {puede('precios:escribir') && (
          <Link className={css.tarea} href="/panel/descuentos">
            <span className={css.nombre}>Poner un descuento</span>
            <span>{contar(rebajados.length, 'producto con descuento', 'productos con descuento')}</span>
          </Link>
        )}
        {puede('catalogo:escribir') && (
          <Link className={`${css.tarea} ${css.ancha}`} href="/panel/pagina">
            <span className={css.nombre}>Editar la página</span>
            <Fotos productos={enPortada} />
            <span>Portada, orden del catálogo y ficha de cada producto</span>
          </Link>
        )}
        {puede('costos:leer') && puede('precios:escribir') && (
          <Link className={css.tarea} href="/panel/reglas">
            <span className={css.nombre}>Reglas de precio</span>
            <span>{datos.reglas.map((r) => r.nombre).join(', ') || 'Todavía no hay reglas'}</span>
          </Link>
        )}
      </div>
    </div>
  )
}
