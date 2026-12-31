'use client'
import { cambiarInventario } from '@/entradas/panel/general'
import { Interruptor } from '../basicos/interruptor'
import { Alerta } from '../basicos/mensaje'
import { useGuardar } from '../estado/use-guardar'
import { usePanel } from '../marco/panel'
import css from './ajustes.module.css'
import { Marcas } from './marcas'

export function Ajustes() {
  const { puede } = usePanel()
  return (
    <div className={css.ajustes}>
      {puede('ajustes:escribir') && <Inventario />}
      {puede('catalogo:escribir') && <Marcas />}
      <Instalar />
    </div>
  )
}

function Inventario() {
  const { inventarioActivo } = usePanel().datos
  // No cambia nada de la página, así que no vence su caché: hay que pedir los datos de nuevo.
  const { guardar, ocupado, falla } = useGuardar(cambiarInventario, { refrescar: true })
  return (
    <div className={css.inventario}>
      <Interruptor
        etiqueta="Llevar inventario"
        nota="Agrega un campo opcional de unidades a cada producto. Apagado, no aparece en ninguna parte."
        activo={inventarioActivo}
        ocupado={ocupado}
        alCambiar={(activo) => guardar({ activo, antes: inventarioActivo })}
      />
      <Alerta>{falla?.mensaje}</Alerta>
    </div>
  )
}

const Instalar = () => (
  <section className={css.bloque}>
    <h2>Instalar en el celular o la computadora</h2>
    <p>El panel queda como una aplicación más, con su ícono. Hace falta conexión para usarlo.</p>
    <dl className={css.pasos}>
      <dt>Android, con Chrome</dt>
      <dd>En el menú de tres puntos, «Agregar a la pantalla principal».</dd>
      <dt>iPhone, con Safari</dt>
      <dd>En el botón Compartir, «Agregar a inicio». La primera vez puede pedir iniciar sesión de nuevo.</dd>
      <dt>Computadora, con Chrome o Edge</dt>
      <dd>En el ícono de instalar, al final de la barra de direcciones.</dd>
    </dl>
  </section>
)
