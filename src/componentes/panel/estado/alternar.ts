/** Agrega o quita un `id` de los escogidos. */
export const alternar = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
