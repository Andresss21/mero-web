'use client'
import { Icono } from '../basicos/icono'
import { cambiarDeSesion, pedir } from '../acceso/pedir'
import css from './marco.module.css'

export const Salir = () => (
  <button
    type="button"
    className={css.item}
    onClick={async () => {
      await pedir('/sign-out')
      cambiarDeSesion('/panel/entrar')
    }}
  >
    <Icono nombre="salir" />
    Cerrar sesión
  </button>
)
