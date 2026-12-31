'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { Resultado } from '@/compartido/tipos/resultado'
import { deshacerCambio } from '@/entradas/panel/general'
import { aplicarDescuento } from '@/entradas/panel/precios'
import { Boton } from './basicos/boton'
import { usePanel } from './marco/panel'
import css from './prueba-de-cambio.module.css'

/** Provisional: descuenta un dólar y lo deshace, para ver el cambio en la página. */
export function PruebaDeCambio() {
  const { productos } = usePanel().datos
  const [aviso, setAviso] = useState('')
  const [cambio, setCambio] = useState<string | null>(null)
  const [ocupado, empezar] = useTransition()
  const router = useRouter()

  const hacer = (accion: () => Promise<Resultado<unknown>>, deshecho = false) =>
    empezar(async () => {
      const r = await accion()
      setAviso(r.ok ? (r.cambio?.resumen ?? 'Sin cambios') : r.mensaje)
      if (r.ok) setCambio(deshecho ? null : (r.cambio?.id ?? null))
      router.refresh()
    })

  return (
    <div className={css.prueba}>
      <h1>¿Qué cambia hoy en la página?</h1>
      <p role="status">{aviso}</p>
      {cambio && (
        <Boton
          ocupado={ocupado && 'Un momento…'}
          onClick={() => hacer(() => deshacerCambio({ cambioId: cambio }), true)}
        >
          Deshacer
        </Boton>
      )}
      <ul>
        {productos
          .filter((p) => p.enCatalogo && !p.descuento)
          .map(({ id, version, nombre }) => (
            <li key={id}>
              {nombre}{' '}
              <Boton
                variante="secundario"
                disabled={ocupado}
                onClick={() =>
                  hacer(() => aplicarDescuento({ productos: [{ id, version }], tipo: 'monto', valor: 100 }))
                }
              >
                Descontar $1
              </Boton>
            </li>
          ))}
      </ul>
    </div>
  )
}
