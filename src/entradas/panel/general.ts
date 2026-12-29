'use server'
import * as metricas from '@/lecturas/metricas'
import * as panel from '@/lecturas/panel'
import * as deshacer from '@/operaciones/deshacer'
import * as inventario from '@/operaciones/inventario'
import { accion, lectura } from './accion'

export const obtenerPanel = lectura({ permiso: 'panel:leer', ejecutar: panel.obtenerPanel })
export const obtenerMetricas = lectura({ permiso: 'metricas:leer', ejecutar: metricas.obtenerMetricas })
export const cambiarInventario = accion({
  permiso: 'ajustes:escribir',
  esquema: inventario.entradaInventario,
  ejecutar: inventario.cambiarInventario,
})
// Pide el permiso de leer aquí; `escribir()` exige el de lo que se va a restaurar.
export const deshacerCambio = accion({
  permiso: 'panel:leer',
  esquema: deshacer.entradaDeshacer,
  ejecutar: deshacer.deshacerCambio,
})
