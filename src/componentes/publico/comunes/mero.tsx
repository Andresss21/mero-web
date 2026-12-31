/** Ancho y alto de cada imagen de Mero. El nombre es el del archivo en `public/publico/mero/`. */
export const POSES = {
  asoma: [880, 702],
  c_alegre: [812, 598],
  c_emocion: [794, 616],
  c_sueno: [777, 567],
  c_triste: [812, 598],
  frente: [868, 900],
  hola: [763, 900],
  presenta: [693, 900],
  salto: [698, 900],
  sentado: [775, 900],
} as const

export type Pose = keyof typeof POSES
type Props = { pose: Pose; className?: string }

/** Siempre acompaña a un texto, así que los lectores de pantalla no lo anuncian. */
export function Mero({ pose, className }: Props) {
  const [ancho, alto] = POSES[pose]
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={`/publico/mero/${pose}.webp`}
      width={ancho}
      height={alto}
      alt=""
      loading="lazy"
    />
  )
}
