import CollectionScreen from '#/components/Screens/client/CollectionScrenn'
import {
  publicAllCategorieFn,
  publicAllProductFn,
} from '#/servers/catalog-server'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/collection')({
  loader: async () => {
    const product = await publicAllProductFn()
    const category = await publicAllCategorieFn()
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
