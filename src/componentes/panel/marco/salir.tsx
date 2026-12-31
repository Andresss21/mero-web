'use client'
import { Icono } from '../basicos/icono'
import { cambiarDeSesion, pedir } from '../acceso/pedir'
import css from './marco.module.css'
import { useSalida } from './salida'

export function Salir() {
  const { pedir: pedirSalida } = useSalida()
  return (
    <button
      type="button"
      className={css.item}
      onClick={() =>
        pedirSalida(async () => {
          await pedir('/sign-out')
          cambiarDeSesion('/panel/entrar')
        })
      }
    >
      <Icono nombre="salir" />
      Cerrar sesión
    </button>
  )
}
