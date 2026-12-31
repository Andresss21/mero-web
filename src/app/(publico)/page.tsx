import { Adelanto } from '@/componentes/publico/adelanto/adelanto'
import { TiraDestacados } from '@/componentes/publico/destacados/tira'
import { Portada } from '@/componentes/publico/inicio/portada'
import { Pedido } from '@/componentes/publico/pedido/pedido'
import { Preguntas } from '@/componentes/publico/preguntas/preguntas'
import { Presupuesto } from '@/componentes/publico/presupuesto/presupuesto'
import { Ruta } from '@/componentes/publico/ruta/ruta'

const Inicio = () => (
  <>
    <Portada />
    <TiraDestacados />
    <Pedido />
    <Adelanto />
    <Ruta />
    <Presupuesto />
    <Preguntas />
  </>
)
export default Inicio
