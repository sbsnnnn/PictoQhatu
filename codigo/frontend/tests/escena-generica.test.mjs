import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

test('un plato sin escena propia recibe y conserva sus ingredientes', async () => {
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  try {
    const { PLATOS } = await vite.ssrLoadModule('/src/lib/recetas.ts')
    const { Mesa, destinoVuelo } = await vite.ssrLoadModule('/src/arte/Mesa.tsx')
    const id = 'plato_de_prueba'
    PLATOS[id] = { nombre: 'Plato de prueba', pasos: [['PONER', 'pan'], ['CORTAR', 'tomate']] }
    const piezas = PLATOS[id].pasos.map(([accion, ing]) => ({ accion, ing }))
    const destino = destinoVuelo(id, piezas)
    assert(destino?.x > 110)
    const html = renderToStaticMarkup(createElement(Mesa, { plato: id, piezas, reducir: true, completo: false }))
    assert.match(html, /<ellipse/)
    assert.equal([...html.matchAll(/<image\b/g)].length, 2)
  } finally {
    await vite.close()
  }
})
