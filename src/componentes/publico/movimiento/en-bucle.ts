import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { alCambiarPausa, hayPausa } from './pausa'

/** Una animación que se repite corre solo a la vista y sin pausa. Devuelve cómo dejar de escuchar. */
export function enBucle(animacion: gsap.core.Animation, seVe: Element, alPausar?: () => void) {
  const ponerAlDia = (vista: ScrollTrigger) => {
    animacion.paused(!vista.isActive || hayPausa())
    if (hayPausa()) alPausar?.()
  }
  const vista = ScrollTrigger.create({ trigger: seVe, onToggle: ponerAlDia, onRefresh: ponerAlDia })
  return alCambiarPausa(() => ponerAlDia(vista))
}
