'use client'
import Link from 'next/link'
import { precioVigente } from '@/compartido/funciones/precio-vigente'
import { contar } from '../estado/contar'
import { usePanel } from '../marco/panel'
import css from './inicio.module.css'

/** Una tarjeta por tarea. Se agregan cuando existe su pantalla. */
export function Inicio() {
  const { datos, ahora, puede } = usePanel()
  const dentro = datos.productos.filter((p) => p.enCatalogo)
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
            <span>
              {dentro.length} en catálogo, {datos.productos.length - dentro.length} fuera
            </span>
          </Link>
        )}
        {puede('catalogo:escribir') && (
          <Link className={css.tarea} href="/panel/pagina">
            <span className={css.nombre}>Editar la página</span>
            <span>Portada, orden del catálogo y ficha de cada producto</span>
          </Link>
        )}
        {puede('precios:escribir') && (
          <Link className={css.tarea} href="/panel/descuentos">
            <span className={css.nombre}>Poner un descuento</span>
            <span>{contar(rebajados.length, 'producto con descuento', 'productos con descuento')}</span>
          </Link>
        )}
        {puede('precios:escribir') && (
          <Link className={css.tarea} href="/panel/reglas">
            <span className={css.nombre}>Reglas de precio</span>
            <span>{datos.reglas.map((r) => r.nombre).join(', ') || 'Todavía no hay reglas'}</span>
          </Link>
        )}
      </div>
    </div>
  )
}
