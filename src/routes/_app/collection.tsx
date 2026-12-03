import CollectionScreen from '#/components/Screens/client/CollectionScrenn'
import { allCaegorieFn } from '#/servers/admin/categorie-server'
import { allProductFn } from '#/servers/admin/product-server'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/collection')({
  loader: async () => {
    const product = await allProductFn()
    const category = await allCaegorieFn()
    return {
      product,
      category,
    }
  },
  component: () => {
    const data = Route.useLoaderData()

    return <CollectionScreen product={data.product} category={data.category} />
  },
})
