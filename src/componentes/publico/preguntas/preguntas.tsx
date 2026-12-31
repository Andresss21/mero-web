import { Calcomania } from '../comunes/calcomania'
import { Titulo } from '../comunes/titulo'
import css from './preguntas.module.css'

const PREGUNTAS = [
  [
    '¿Y si lo que busco no está aquí?',
    'Se pregunta igual. Hay acceso al catálogo completo del distribuidor: mandá el modelo, se cotiza y vos decidís.',
  ],
  ['¿Cuánto tarda?', 'Quince días o menos. Depende de la pieza, y la fecha te la dicen antes de confirmar.'],
  ['¿Cómo se paga?', 'En efectivo, con Visa o Mastercard, o por transferencia. Siempre al recibir.'],
  [
    '¿Cómo sé si le queda a mi PC?',
    'Mandá una foto de tu PC por dentro o el modelo de tu placa. Se revisa antes de pedir nada.',
  ],
] as const

export const Preguntas = () => (
  <section className={css.preguntas} id="preguntas" aria-label="Preguntas">
    <div className={css.lado}>
      <Titulo>Lo que siempre preguntan</Titulo>
      <Calcomania className={css.calcomania} pose="gamer" angulo={150} />
    </div>
    <div>
      {PREGUNTAS.map(([pregunta, respuesta], i) => (
        <details key={pregunta} open={i === 0}>
          <summary>{pregunta}</summary>
          <p>{respuesta}</p>
        </details>
      ))}
    </div>
  </section>
)
