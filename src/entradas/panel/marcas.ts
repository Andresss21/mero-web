'use server'
import * as marcas from '@/operaciones/marcas'
import { accion } from './accion'

export const crearMarcas = accion({
  permiso: 'catalogo:escribir',
  esquema: marcas.entradaCrearMarcas,
  ejecutar: marcas.crearMarcas,
})
export const editarMarca = accion({
  permiso: 'catalogo:escribir',
  esquema: marcas.entradaEditarMarca,
  ejecutar: marcas.editarMarca,
})
export const borrarMarca = accion({
  permiso: 'catalogo:escribir',
  esquema: marcas.entradaBorrarMarca,
  ejecutar: marcas.borrarMarca,
})
