const TRAZOS = {
  bien: 'M4 10.5l4 4 8-9',
  subir: 'M10 16V5M5 10l5-5 5 5',
  volver: 'M16 10H4M9 5l-5 5 5 5',
  avanzar: 'M4 10h12M11 5l5 5-5 5',
  descuento: 'M5 15L15 5M4 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 14a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  regla: 'M3 10V3h7l7 7-7 7zM6.5 6.5h.01',
  pagina: 'M3 4h14v12H3zM3 8h14M8 8v8',
  metricas: 'M4 16V9M10 16V4M16 16v-5',
  rotar: 'M4 7h12l-3-3M16 13H4l3 3',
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
