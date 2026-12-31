'use client'
import { useEffect, useRef, useState } from 'react'
import boton from '../comunes/boton.module.css'
import { EnlaceWhatsapp } from '../comunes/enlace-whatsapp'
import { Mero, type Pose } from '../comunes/mero'
import { dePresupuesto } from '../mensajes/mensajes'
import { rebotar } from '../movimiento/rebotar'
import css from './presupuesto.module.css'

const BUSCA = ['una PC completa', 'mejorar mi PC', 'un monitor', 'una laptop', 'accesorios']
const USOS = ['jugar', 'trabajar', 'estudiar', 'diseñar y editar', 'programar']

// En dólares.
const MINIMO = 50
const MAXIMO = 2500

/** Hasta qué monto pone cada cara. */
const CARAS: [hasta: number, pose: Pose][] = [
  [200, 'c_decidido'],
  [600, 'c_feliz'],
  [1100, 'c_guino'],
  [1900, 'c_emocion'],
  [Infinity, 'c_sorpresa'],
]

/** Una frase que se completa y termina en un mensaje de WhatsApp. */
export function Presupuesto() {
  const [busca, setBusca] = useState(BUSCA[0]!)
  const [uso, setUso] = useState(USOS[0]!)
  const [monto, setMonto] = useState(700)
  const parte = (monto - MINIMO) / (MAXIMO - MINIMO)
  const oMas = monto >= MAXIMO ? ' o más' : ''
  const cifra = `$${monto.toLocaleString('en-US')}${oMas}`
  const cara = CARAS.find(([hasta]) => monto < hasta)![1]

  // Se puede cambiar algo antes de que React arranque: entonces manda lo que se ve.
  const campos = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const [enBusca, enUso] = campos.current!.querySelectorAll('select')
    setBusca(enBusca!.value)
    setUso(enUso!.value)
    setMonto(campos.current!.querySelector('input')!.valueAsNumber)
  }, [])

  const dibujo = useRef<HTMLDivElement>(null)
  const anterior = useRef(cara)
  useEffect(() => {
    if (anterior.current === cara) return
    anterior.current = cara
    return rebotar(dibujo.current!)
  }, [cara])

  return (
    <section className={css.presupuesto} id="presupuesto" aria-label="Presupuesto">
      <div ref={campos}>
        <p className={css.frase}>
          Quiero <Opciones nombre="Qué buscás" valor={busca} opciones={BUSCA} alCambiar={setBusca} /> para{' '}
          <Opciones nombre="Para qué" valor={uso} opciones={USOS} alCambiar={setUso} /> con{' '}
          <output htmlFor="monto" style={{ fontStretch: `${68 + 74 * parte}%` }}>
            {cifra}
          </output>
        </p>
        <input
          className={css.monto}
          id="monto"
          type="range"
          min={MINIMO}
          max={MAXIMO}
          step={50}
          value={monto}
          aria-label="Presupuesto en dólares"
          aria-valuetext={`${monto} dólares${oMas}`}
          style={{ '--lleno': `${parte * 100}%` } as React.CSSProperties}
          onChange={(e) => setMonto(e.target.valueAsNumber)}
        />
        <div className={css.pedir}>
          <p>Contanos la idea y te arman una propuesta. Preguntar no compromete a nada.</p>
          <EnlaceWhatsapp
            className={boton.boton}
            mensaje={dePresupuesto(busca, uso, cifra)}
            registro={{ via: 'presupuesto', busca, uso, montoCentavos: monto * 100 }}
          >
            Pedir propuesta
          </EnlaceWhatsapp>
        </div>
      </div>
      <div className={css.cara} ref={dibujo}>
        {CARAS.map(([, pose]) => (
          <Mero key={pose} pose={pose} className={pose === cara ? css.puesta : ''} />
        ))}
      </div>
    </section>
  )
}

type PropsDeOpciones = {
  nombre: string
  valor: string
  opciones: string[]
  alCambiar: (valor: string) => void
}
const Opciones = ({ nombre, valor, opciones, alCambiar }: PropsDeOpciones) => (
  <select aria-label={nombre} value={valor} onChange={(e) => alCambiar(e.target.value)}>
    {opciones.map((o) => (
      <option key={o}>{o}</option>
    ))}
  </select>
)
