import assert from 'node:assert/strict'
import test from 'node:test'
import { fetchProduct } from '../src/entities/product/api/fetch-product.ts'

const id = 190366268
const photoRoute = { host: 'basket-12.wbbasket.ru', vol_range_from: 1903, vol_range_to: 1903 }
const routes = { photos: [photoRoute], video: [] }

function mockCard(context, media) {
  context.mock.method(globalThis, 'fetch', async () => Response.json({ nm_id: id, media }))
}

test('opens the eight-photo card when WB omits has_video', async context => {
  mockCard(context, { photo_count: 8 })
  const product = await fetchProduct(id, routes, new AbortController().signal)

  assert.equal(product.photos.length, 8)
  assert.equal(product.hasVideo, false)
  assert.equal(product.videoBaseUrl, undefined)
})

test('rejects an invalid has_video value when the field is present', async context => {
  mockCard(context, { photo_count: 8, has_video: 'false' })
  await assert.rejects(
    fetchProduct(id, routes, new AbortController().signal),
    /Карточка имеет неизвестный формат/,
  )
})
