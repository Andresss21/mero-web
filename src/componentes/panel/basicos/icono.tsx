const TRAZOS = {
  ajustes: 'M3 6h7M14 6h3M12 4v4M3 14h3M10 14h7M8 12v4',
  inicio: 'M3 9l7-6 7 6v8H3z',
  menu: 'M3 5h14M3 10h14M3 15h14',
  salir: 'M12 4H4v12h8M9 10h8M14 7l3 3-3 3',
}
export type NombreDeIcono = keyof typeof TRAZOS

/** Siempre acompaña a un texto; por eso no se anuncia. */
export const Icono = ({ nombre }: { nombre: NombreDeIcono }) => (
  <svg
    width={20}
    height={20}
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d={TRAZOS[nombre]} />
  </svg>
)
