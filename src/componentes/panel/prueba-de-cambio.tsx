'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { ProductoDelPanel } from '@/compartido/tipos/panel'
import type { Resultado } from '@/compartido/tipos/resultado'
import { deshacerCambio } from '@/entradas/panel/general'
import { aplicarDescuento } from '@/entradas/panel/precios'

/** Provisional: descuenta un dólar y lo deshace, para ver el cambio en la página. */
export function PruebaDeCambio({ productos }: { productos: ProductoDelPanel[] }) {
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
    <>
      <p role="status">{aviso}</p>
      {cambio && (
        <button
          type="button"
          disabled={ocupado}
          onClick={() => hacer(() => deshacerCambio({ cambioId: cambio }), true)}
        >
          Deshacer
        </button>
      )}
      <ul>
        {productos
          .filter((p) => p.enCatalogo && !p.descuento)
          .map(({ id, version, nombre }) => (
            <li key={id}>
              {nombre}{' '}
              <button
                type="button"
                disabled={ocupado}
                onClick={() =>
                  hacer(() => aplicarDescuento({ productos: [{ id, version }], tipo: 'monto', valor: 100 }))
                }
              >
                Descontar $1
              </button>
            </li>
          ))}
      </ul>
    </>
  )
}
