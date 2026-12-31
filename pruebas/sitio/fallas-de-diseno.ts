import type { Page } from '@playwright/test'

/**
 * Lo que se nota a la vista y las demás pruebas no miran: textos encimados, cortados o pegados al borde de
 * su recuadro, y pantallas que se salen de lado. Mide las letras, no sus cajas. La ventana debe ser tan alta
 * como el contenido: así lo fijo no tapa nada.
 */
export const fallasDeDiseno = (page: Page) =>
  page.evaluate(() => {
    const fallas = new Set<string>()
    const ancho = document.documentElement.clientWidth
    if (document.documentElement.scrollWidth > ancho)
      fallas.add(`la pantalla mide ${document.documentElement.scrollWidth} y se ve ${ancho}`)

    const raiz = document.querySelector('dialog[open]') ?? document.body
    const pintado = (e: Element) => {
      const { backgroundColor: fondo, borderTopWidth: borde } = getComputedStyle(e)
      return borde !== '0px' || !/^rgba\(.*, 0\)$|^transparent$/.test(fondo)
    }
    type Letras = { texto: string; de: Element; cajas: DOMRect[] }
    const letras: Letras[] = []
    const textos = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT)
    while (textos.nextNode()) {
      const nodo = textos.currentNode
      const de = nodo.parentElement!
      const texto = nodo.textContent!.trim()
      if (!texto || !de.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue
      if (de.closest('select, script, style, [inert]')) continue
      // Solo para lectores de pantalla.
      if (de.closest('*') && getComputedStyle(de).clipPath !== 'none') continue
      const rango = document.createRange()
      rango.selectNodeContents(nodo)
      const cajas = [...rango.getClientRects()].map((r) => {
        // El alto de una línea incluye aire arriba y abajo de las letras.
        const aire = r.height * 0.24
        return new DOMRect(r.x, r.y + aire, r.width, r.height - 2 * aire)
      })
      letras.push({ texto: texto.slice(0, 40), de, cajas })

      let e: Element | null = de
      while (e && e !== raiz.parentElement) {
        const estilo = getComputedStyle(e)
        const caja = e.getBoundingClientRect()
        const recorta = estilo.overflowX !== 'visible'
        const seDesliza = /auto|scroll/.test(estilo.overflowX)
        for (const c of cajas) {
          if (
            recorta &&
            !seDesliza &&
            (c.right > caja.right + 1 || c.bottom > caja.bottom + 1 || c.left < caja.left - 1)
          )
            fallas.add(`cortado: «${texto.slice(0, 40)}»`)
        }
        if (seDesliza) break
        if (pintado(e)) {
          const orilla = Math.min(
            ...cajas.flatMap((c) => [
              c.left - caja.left,
              caja.right - c.right,
              c.top - caja.top,
              caja.bottom - c.bottom,
            ]),
          )
          // Las vistas previas van a escala: el mínimo depende de la letra.
          if (orilla < Math.min(3, parseFloat(getComputedStyle(de).fontSize) * 0.25))
            fallas.add(`pegado al borde (${Math.round(orilla)} px): «${texto.slice(0, 40)}»`)
          break
        }
        e = e.parentElement
      }
    }
    for (const [i, a] of letras.entries())
      for (const b of letras.slice(i + 1)) {
        if (a.de.contains(b.de) && a.de === b.de) continue
        const choca = a.cajas.some((x) =>
          b.cajas.some(
            (y) =>
              Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 &&
              Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1,
          ),
        )
        if (choca) fallas.add(`encimados: «${a.texto}» y «${b.texto}»`)
      }
    // Un recuadro (la etiqueta de descuento) también puede tapar letras ajenas con su relleno.
    for (const e of raiz.querySelectorAll('article em')) {
      const r = e.getBoundingClientRect()
      for (const { texto, de, cajas } of letras)
        if (
          !e.contains(de) &&
          cajas.some(
            (c) =>
              Math.min(c.right, r.right) - Math.max(c.left, r.left) > 0 &&
              Math.min(c.bottom, r.bottom) - Math.max(c.top, r.top) > 0,
          )
        )
          fallas.add(`«${e.textContent}» tapa «${texto}»`)
    }
    return [...fallas]
  })
