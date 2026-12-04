import assert from 'node:assert/strict'
import test from 'node:test'
import { QueryClient } from '@tanstack/react-query'
import { productQuery } from '../src/entities/product/api/product-query.ts'

test('retries a failed CDN lookup and caches routes across products', async t => {
  const client = new QueryClient()
  const id = 190366268
  let lookups = 0
  const host = { host: 'basket-12.wbbasket.ru', vol_range_from: 1903, vol_range_to: 1903 }

  t.mock.method(globalThis, 'fetch', async url => {
    if (url.endsWith('/upstreams')) {
      lookups += 1
      if (lookups === 1) return new Response(null, { status: 503 })
      const routes = [{ method: 'range', hosts: [host] }]

      return Response.json({ origin: { mediabasket_route_map: routes } })
    }

    const nm = Number(new URL(url).pathname.split('/')[3])

    return Response.json({ nm_id: nm, media: { photo_count: 2 } })
  })

  await assert.rejects(client.fetchQuery(productQuery(client, id)), /загрузить карту CDN/)
  assert.equal((await client.fetchQuery(productQuery(client, id))).photos.length, 2)
  assert.equal((await client.fetchQuery(productQuery(client, id + 1))).id, id + 1)
  assert.equal(lookups, 2)
})
