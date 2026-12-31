import { Campo, Texto } from '../basicos/campo'

/** Los seis números que muestra la aplicación. */
export const CampoCodigo = ({ autoFocus }: { autoFocus?: boolean }) => (
  <Campo etiqueta="Código de la aplicación" ayuda="Los seis números que muestra ahora.">
    <Texto
      name="codigo"
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="\s*\d{6}\s*"
      autoFocus={autoFocus}
      required
    />
  </Campo>
)
