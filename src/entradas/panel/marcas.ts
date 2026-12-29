'use server'
import * as operaciones from '@/operaciones/editar-marca'
import { accion } from './accion'

export const editarMarca = accion({
  permiso: 'catalogo:escribir',
  esquema: operaciones.entradaEditarMarca,
  ejecutar: operaciones.editarMarca,
})
