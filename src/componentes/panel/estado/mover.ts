/** Lleva un elemento a otro lugar y corre los demás. Fuera de la lista, no hace nada. */
export const mover = <T>(lista: T[], de: number, a: number) =>
  a < 0 || a >= lista.length ? lista : lista.toSpliced(de, 1).toSpliced(a, 0, lista[de]!)
