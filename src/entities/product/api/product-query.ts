import { queryOptions, skipToken, type QueryClient } from '@tanstack/react-query'
import { fetchProduct } from './fetch-product.ts'
import { fetchRoutes } from './fetch-routes.ts'

const routesQuery = queryOptions({
  queryKey: ['wb-cdn-routes'],
  queryFn: ({ signal }) => fetchRoutes(signal),
  retry: false,
  staleTime: 30 * 60 * 1000,
})

export function productQuery(client: QueryClient, id: number | null) {
  return queryOptions({
    queryKey: ['wb-product', id],
    queryFn: id === null ? skipToken : async ({ signal }) => {
      const routes = await client.fetchQuery(routesQuery)

      signal.throwIfAborted()
      return fetchProduct(id, routes, signal)
    },
  })
}
