'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { faltaParaPublicar } from '@/compartido/funciones/falta-para-publicar'
import type { ProductoDelPanel } from '@/compartido/tipos/panel'
import { guardarProducto } from '@/entradas/panel/productos'
import { Boton } from '../basicos/boton'
import { Icono } from '../basicos/icono'
import { Alerta } from '../basicos/mensaje'
import { BarraDeAccion, Pantalla } from '../basicos/pantalla'
import { conConflicto } from '../estado/con-conflicto'
import { Conflicto } from '../estado/conflicto'
import { useBorrador } from '../estado/use-borrador'
import { useGuardar } from '../estado/use-guardar'
import type { Foto } from '../foto/campo-foto'
import { olvidarFotos, subirFoto } from '../foto/foto-local'
import { EnlaceDelPanel } from '../marco/enlace-del-panel'
import { usePanel } from '../marco/panel'
import type { Vista } from '../negocio/vista-de-producto'
import {
  armarEnvio,
  borradorDe,
  describirCambios,
  hayNumerosMalEscritos,
  precioDe,
  type BorradorDeProducto,
  type Paso,
} from './borrador'
import css from './ficha.module.css'
import { PasoDatos } from './paso-datos'
import { PasoFoto } from './paso-foto'
import { PasoLugar } from './paso-lugar'
import { PasoPrecio } from './paso-precio'
import { VistaPrevia } from './vista-previa'

const LISTA = '/panel/pagina'
const PASOS = [
  { id: 'foto', nombre: 'Foto' },
  { id: 'datos', nombre: 'Datos' },
  { id: 'precio', nombre: 'Precio' },
  { id: 'lugar', nombre: 'Lugar' },
] as const
type IdDePaso = (typeof PASOS)[number]['id']

const pasoDe = (campo: string): IdDePaso =>
  /^foto/.test(campo)
    ? 'foto'
    : /^(precio|descuento)/.test(campo)
      ? 'precio'
      : /^(puesto|enCatalogo)/.test(campo)
        ? 'lugar'
        : 'datos'

/** Primero la foto y después el producto que la usa. */
async function guardarConFoto({ envio, foto }: { envio: ReturnType<typeof armarEnvio>; foto: Foto | null }) {
  if (!foto || foto.id !== null) return guardarProducto(envio)
  const subida = await subirFoto(foto)
  return subida.ok ? guardarProducto({ ...envio, fotoId: subida.datos }) : subida
}

export function EditarProducto({ id }: { id: string }) {
  const producto = usePanel().datos.productos.find((p) => p.id === id)
  if (producto) return <Ficha key={id} producto={producto} />
  return (
    <Pantalla titulo="Producto" volver={<Volver />}>
      <p>Este producto ya no existe.</p>
    </Pantalla>
  )
}

/** Sin `producto`, crea uno. */
export function Ficha({ producto = null }: { producto?: ProductoDelPanel | null }) {
  const { datos } = usePanel()
  const borrador = useBorrador(borradorDe(producto, datos))
  const { valor: b, base, sucio, cambiar, reiniciar, ajeno } = borrador
  const guardado = useGuardar(guardarConFoto)
  const { falla, ocupado } = guardado
  const primero: IdDePaso = producto ? 'datos' : 'foto'
  const [paso, setPaso] = useState<IdDePaso>(primero)
  const [vista, setVista] = useState<Vista>('catalogo')
  const router = useRouter()
  // Next.js guarda oculta la pantalla: sin esto, la próxima vez abriría donde quedó.
  useEffect(
    () => () => {
      setPaso(primero)
      setVista('catalogo')
    },
    [primero],
  )
  // El mismo al reintentar: si el primer intento sí llegó, el servidor no crea otro.
  const idNuevo = useRef<string>(null)

  // Un error abre el paso donde está su campo y pone ahí el foco.
  const [atendida, setAtendida] = useState(falla)
  if (falla !== atendida) {
    setAtendida(falla)
    const campo = Object.keys(falla?.campos ?? {})[0]
    if (campo) setPaso(pasoDe(campo))
  }
  const cuerpo = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (falla?.campos) cuerpo.current?.querySelector<HTMLElement>('[aria-invalid]')?.focus()
  }, [falla])

  const minimo = [...(b.nombre.trim() ? [] : ['nombre']), ...(b.categoriaId ? [] : ['categoría'])]
  const { precioCentavos } = precioDe(b, datos.reglas)
  const paraPublicar = b.enCatalogo ? faltaParaPublicar({ tieneFoto: b.foto !== null, precioCentavos }) : []
  const falta = [...minimo, ...paraPublicar]
  const malEscritos = hayNumerosMalEscritos(b, datos)
  const sePuedeGuardar = sucio && !minimo.length && !malEscritos

  const guardar = (final: BorradorDeProducto) => {
    const id = producto?.id ?? (idNuevo.current ??= crypto.randomUUID())
    guardado.guardar({ envio: armarEnvio(id, final, base, datos), foto: final.foto }, () => {
      olvidarFotos()
      idNuevo.current = null
      reiniciar()
      router.push(LISTA)
    })
  }

  const siguiente = PASOS[PASOS.findIndex((p) => p.id === paso) + 1]
  const props: Paso = { b, cambiar, error: (campo) => falla?.campos?.[campo] }
  return (
    <Pantalla
      titulo={producto ? 'Editar producto' : 'Agregar producto'}
      volver={<Volver />}
      acciones={
        <nav className={css.pasos} aria-label="Pasos">
          {PASOS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={css.paso}
              aria-current={p.id === paso ? 'step' : undefined}
              onClick={() => setPaso(p.id)}
            >
              {p.nombre}
            </button>
          ))}
        </nav>
      }
      lado={<VistaPrevia b={b} cambiar={cambiar} vista={vista} alCambiarVista={setVista} />}
      pie={
        <BarraDeAccion
          texto={
            malEscritos
              ? 'Hay números por corregir.'
              : falta.length
                ? `Falta: ${falta.join(', ')}.`
                : sucio
                  ? 'Cambios sin guardar'
                  : 'Sin cambios'
          }
          nota={
            <Alerta>
              {!falla?.campos && !(falla?.codigo === 'CONFLICTO' && ajeno) && conConflicto(falla)}
            </Alerta>
          }
        >
          {paraPublicar.length > 0 && (
            <Boton
              variante="secundario"
              disabled={!sePuedeGuardar}
              ocupado={ocupado && 'Guardando…'}
              onClick={() => guardar({ ...b, enCatalogo: false, puesto: null })}
            >
              Guardar fuera del catálogo
            </Boton>
          )}
          {!producto && siguiente ? (
            <Boton onClick={() => setPaso(siguiente.id)}>Siguiente</Boton>
          ) : (
            <Boton
              disabled={!sePuedeGuardar || falta.length > 0}
              ocupado={ocupado && 'Guardando…'}
              onClick={() => guardar(b)}
            >
              {b.enCatalogo ? 'Guardar y publicar' : 'Guardar'}
            </Boton>
          )}
        </BarraDeAccion>
      }
    >
      <div ref={cuerpo} className={css.campos}>
        {paso === 'foto' && <PasoFoto {...props} />}
        {paso === 'datos' && <PasoDatos {...props} />}
        {paso === 'precio' && <PasoPrecio {...props} />}
        {paso === 'lugar' && (
          <PasoLugar {...props} id={producto?.id ?? null} alDestacar={() => setVista('destacado')} />
        )}
      </div>
      <Conflicto borrador={borrador} guardado={guardado} describir={describirCambios(datos)} />
    </Pantalla>
  )
}

const Volver = () => (
  <EnlaceDelPanel className={css.volver} href={LISTA} aria-label="Volver">
    <Icono nombre="volver" />
  </EnlaceDelPanel>
)
