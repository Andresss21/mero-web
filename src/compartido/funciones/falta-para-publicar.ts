/** Lo que le falta a un producto para estar en el catálogo. */
export const faltaParaPublicar = (p: { tieneFoto: boolean; precioCentavos: number | null }) => [
  ...(p.tieneFoto ? [] : ['foto']),
  ...(p.precioCentavos === null ? ['precio'] : []),
]
