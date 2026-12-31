export const contar = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

/** `a`, `a y b`, `a, b y c`. */
export const enumerar = (partes: string[]) => new Intl.ListFormat('es').format(partes)
