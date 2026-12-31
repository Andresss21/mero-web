import { Icono } from '../basicos/icono'
import { EnlaceDelPanel } from './enlace-del-panel'
import css from './volver.module.css'

export const Volver = ({ a }: { a: string }) => (
  <EnlaceDelPanel className={css.volver} href={a} aria-label="Volver">
    <Icono nombre="volver" />
  </EnlaceDelPanel>
)
