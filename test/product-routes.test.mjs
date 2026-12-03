import assert from 'node:assert/strict'
import test from 'node:test'
import { fetchProduct } from '../src/entities/product/api/fetch-product.ts'
import { fetchRoutes } from '../src/entities/product/api/fetch-routes.ts'

const id = 190366268
const photoHost = { host: 'basket-12.wbbasket.ru', vol_range_from: 1903, vol_range_to: 1903 }
const videoHost = { host: 'video.wbbasket.ru', vol_range_from: 140, vol_range_to: 140 }
const photoBase = 'https://basket-12.wbbasket.ru/vol1903/part190366/190366268'
const photoMap = [{ method: 'range', hosts: [photoHost] }]

function mockCdn(context, photos, video) {
  context.mock.method(globalThis, 'fetch', async url => {
    if (url === 'https://cdn.wbbasket.ru/api/v3/upstreams') {
      return Response.json({ origin: { mediabasket_route_map: photos, videonme_route_map: video } })
    }

    assert.equal(url, `${photoBase}/info/ru/card.json`)
    return Response.json({ nm_id: id, media: { photo_count: 2, has_video: true } })
  })
}

for (const [scenario, videoMap] of [
  ['missing video map', undefined],
  ['empty video map', []],
  ['unsupported routing method', [{ method: 'mod', hosts: [videoHost] }]],
  ['invalid host', [{ method: 'range', hosts: [{ ...videoHost, host: 'invalid' }] }]],
  ['unmapped video volume', [{ method: 'range', hosts: [photoHost] }]],
]) {
  test(`keeps photos available with ${scenario}`, async context => {
    mockCdn(context, photoMap, videoMap)
    const product = await fetchProduct(id, await fetchRoutes(), new AbortController().signal)

    assert.deepEqual(product.photos.map(photo => photo.sources), [
      [`${photoBase}/images/big/1.webp`],
      [`${photoBase}/images/big/2.webp`],
    ])
    assert.equal(product.hasVideo, true)
    assert.equal(product.videoBaseUrl, undefined)
  })
}

test('resolves the video URL when its volume has a route', async context => {
  mockCdn(context, photoMap, [{ method: 'range', hosts: [videoHost] }])
  const product = await fetchProduct(id, await fetchRoutes(), new AbortController().signal)

  assert.equal(product.videoBaseUrl, 'https://video.wbbasket.ru/vol140/part19036/190366268')
})

test('reports an unusable photo map before fetching the card', async context => {
  mockCdn(context, [], [{ method: 'range', hosts: [videoHost] }])
  await assert.rejects(fetchRoutes(), /Карта CDN фотографий/)
})
