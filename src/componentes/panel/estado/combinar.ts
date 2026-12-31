/** Para datos simples: textos, números, listas y objetos con sus campos en el mismo orden. */
export const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Lo que la persona no tocó toma el valor nuevo; lo que sí tocó conserva lo escrito. */
export function combinar<T extends object>(base: T, nuevo: T, escrito: T): T {
  const campos = Object.keys(escrito) as (keyof T)[]
  return Object.fromEntries(campos.map((c) => [c, igual(escrito[c], base[c]) ? nuevo[c] : escrito[c]])) as T
}
