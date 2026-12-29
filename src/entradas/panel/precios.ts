'use server'
import * as descuentos from '@/operaciones/descuentos'
import * as reglas from '@/operaciones/reglas'
import { accion } from './accion'

export const aplicarDescuento = accion({
  permiso: 'precios:escribir',
  esquema: descuentos.entradaDescuento,
  ejecutar: descuentos.aplicarDescuento,
})
export const quitarDescuento = accion({
  permiso: 'precios:escribir',
  esquema: descuentos.entradaQuitarDescuento,
  ejecutar: descuentos.quitarDescuento,
})
export const guardarRegla = accion({
  permiso: 'precios:escribir',
  esquema: reglas.entradaGuardarRegla,
  ejecutar: reglas.guardarRegla,
})
export const eliminarRegla = accion({
  permiso: 'precios:escribir',
  esquema: reglas.entradaEliminarRegla,
  ejecutar: reglas.eliminarRegla,
})
