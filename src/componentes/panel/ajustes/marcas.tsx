'use client'
import { useState } from 'react'
import type { Marca } from '@/compartido/tipos/panel'
import { crearMarcas } from '@/entradas/panel/marcas'
import { Boton } from '../basicos/boton'
import { Campo, TextoLargo } from '../basicos/campo'
import { Alerta, Mensaje } from '../basicos/mensaje'
import { useBorrador } from '../estado/use-borrador'
import { useGuardar } from '../estado/use-guardar'
import { usePanel } from '../marco/panel'
import css from './ajustes.module.css'
import { FilaDeMarca } from './fila-de-marca'
import { fallaDeMarcas, leerMarcas } from './leer-marcas'

const SIN_ESCRIBIR = { texto: '' }

export function Marcas() {
  const { marcas } = usePanel().datos
  return (
    <section className={css.bloque}>
      <h2>Marcas</h2>
      <Mensaje tono="nota">Se sugieren al escribir la marca de un producto.</Mensaje>
      <AgregarMarcas />
      {marcas.length === 0 && <p>Todavía no hay marcas.</p>}
      <ul>
        {marcas.map((marca) => (
          <FilaDeMarca key={marca.id} marca={marca} />
        ))}
      </ul>
    </section>
  )
}

function AgregarMarcas() {
  const { valor, cambiar, reiniciar } = useBorrador(SIN_ESCRIBIR)
  const { guardar, ocupado, falla } = useGuardar(crearMarcas)
  const [yaEstaban, setYaEstaban] = useState<Marca[]>([])
  const nombres = leerMarcas(valor.texto)
  return (
    <form
      className={css.agregar}
      onSubmit={(e) => {
        e.preventDefault()
        setYaEstaban([])
        guardar({ nombres }, ({ existentes }) => {
          setYaEstaban(existentes)
          reiniciar()
        })
      }}
    >
      <Campo
        etiqueta="Agregar marcas"
        ayuda="Una o varias, separadas por comas o en renglones distintos."
        error={fallaDeMarcas(nombres, falla?.campos)}
      >
        <TextoLargo value={valor.texto} onChange={(e) => cambiar({ texto: e.target.value })} />
      </Campo>
      <Alerta>{!falla?.campos && falla?.mensaje}</Alerta>
      <div role="status">
        {yaEstaban.length > 0 && (
          <Mensaje tono="nota">
            Ya {yaEstaban.length === 1 ? 'estaba' : 'estaban'}:{' '}
            {yaEstaban.map((m) => (m.activa ? m.nombre : `${m.nombre} (retirada)`)).join(', ')}.
          </Mensaje>
        )}
      </div>
      <Boton type="submit" disabled={nombres.length === 0} ocupado={ocupado && 'Guardando…'}>
        Agregar
      </Boton>
    </form>
  )
}
