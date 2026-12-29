'use server'
import { entradaGuardarProducto, guardarProducto as guardar } from '@/operaciones/guardar-producto'
import * as lugares from '@/operaciones/lugares'
import { accion } from './accion'

export const guardarProducto = accion({
  permiso: 'catalogo:escribir',
  esquema: entradaGuardarProducto,
  ejecutar: guardar,
})
export const rotarProductos = accion({
  permiso: 'catalogo:escribir',
  esquema: lugares.entradaRotar,
  ejecutar: lugares.rotarProductos,
})
export const ordenarCategoria = accion({
  permiso: 'catalogo:escribir',
  esquema: lugares.entradaOrdenar,
  ejecutar: lugares.ordenarCategoria,
})
export const guardarPortada = accion({
  permiso: 'portada:escribir',
  esquema: lugares.entradaPortada,
  ejecutar: lugares.guardarPortada,
})
