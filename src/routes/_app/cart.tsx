import CartScrenn from '#/components/Screens/client/CartScrenn'
import { publicAllProductFn } from '#/servers/catalog-server'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/cart')({
  loader: async () => {
    const data = await publicAllProductFn()
    return data
  },
  component: () => {
    const data = Route.useLoaderData()
    return <CartScrenn product={data} />
  },
})
