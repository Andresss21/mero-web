'use client'
import { useState } from 'react'
import type { DatosPanel } from '@/compartido/tipos/panel'
import { LARGO } from '@/compartido/tipos/negocio'
import { borrarMarca, editarMarca } from '@/entradas/panel/marcas'
import { Boton } from '../basicos/boton'
import { Campo, Texto } from '../basicos/campo'
import { Alerta, Mensaje } from '../basicos/mensaje'
import { Conflicto } from '../estado/conflicto'
import { useBorrador } from '../estado/use-borrador'
import { useGuardar } from '../estado/use-guardar'
import css from './ajustes.module.css'

type MarcaConUso = DatosPanel['marcas'][number]

export function FilaDeMarca({ marca }: { marca: MarcaConUso }) {
  // Al terminar de editar, el foco vuelve al botón que abrió el campo.
  const [modo, setModo] = useState<'ver' | 'editar' | 'editada'>('ver')
  return (
    <li className={css.marca}>
      {modo === 'editar' ? (
        <Editar marca={marca} alTerminar={() => setModo('editada')} />
      ) : (
        <Ver marca={marca} conFoco={modo === 'editada'} alEditar={() => setModo('editar')} />
      )}
    </li>
  )
}

function Ver(p: { marca: MarcaConUso; conFoco: boolean; alEditar: () => void }) {
  const { id, version, nombre, activa, productos } = p.marca
  const edicion = useGuardar(editarMarca)
  const borrado = useGuardar(borrarMarca)
  return (
    <>
      <div className={css.fila}>
        <div>
          <p className={css.nombre}>
            {nombre} {!activa && <span className={css.retirada}>Retirada</span>}
          </p>
          <Mensaje tono="nota">{productos === 1 ? '1 producto' : `${productos} productos`}</Mensaje>
        </div>
        <div className={css.botones}>
          <Boton variante="texto" aria-label={`Editar ${nombre}`} autoFocus={p.conFoco} onClick={p.alEditar}>
            Editar
          </Boton>
          <Boton
            variante="texto"
            aria-label={`${activa ? 'Retirar' : 'Reactivar'} ${nombre}`}
            ocupado={edicion.ocupado && 'Guardando…'}
            onClick={() => edicion.guardar({ id, version, nombre, activa: !activa })}
          >
            {activa ? 'Retirar' : 'Reactivar'}
          </Boton>
          {productos === 0 && (
            <Boton
              variante="texto"
              aria-label={`Borrar ${nombre}`}
              ocupado={borrado.ocupado && 'Borrando…'}
              onClick={() => borrado.guardar({ id, version })}
            >
              Borrar
            </Boton>
          )}
        </div>
      </div>
      <Alerta>{edicion.falla?.mensaje ?? borrado.falla?.mensaje}</Alerta>
    </>
  )
}

function Editar({ marca, alTerminar }: { marca: MarcaConUso; alTerminar: () => void }) {
  const { id, version, nombre, activa } = marca
  const borrador = useBorrador({ id, version, nombre, activa })
  const guardado = useGuardar(editarMarca)
  const { falla } = guardado
  return (
    <form
      className={css.bloque}
      onSubmit={(e) => {
        e.preventDefault()
        if (borrador.sucio) guardado.guardar(borrador.valor, alTerminar)
        else alTerminar()
      }}
    >
      <Campo etiqueta={`Nombre de ${nombre}`} error={falla?.campos?.nombre}>
        <Texto
          value={borrador.valor.nombre}
          maxLength={LARGO.marca}
          autoFocus
          onChange={(e) => borrador.cambiar({ nombre: e.target.value })}
        />
      </Campo>
      <Alerta>{!falla?.campos && falla?.mensaje}</Alerta>
      <div className={css.botones}>
        <Boton type="submit" ocupado={guardado.ocupado && 'Guardando…'}>
          Guardar
        </Boton>
        <Boton variante="secundario" onClick={alTerminar}>
          Cancelar
        </Boton>
      </div>
      <Conflicto
        borrador={borrador}
        guardado={guardado}
        describir={(antes, despues) => [
          ...(antes.nombre !== despues.nombre
            ? [`El nombre pasó de «${antes.nombre}» a «${despues.nombre}».`]
            : []),
          ...(antes.activa !== despues.activa
            ? [despues.activa ? 'La marca se reactivó.' : 'La marca se retiró.']
            : []),
        ]}
      />
    </form>
  )
}
