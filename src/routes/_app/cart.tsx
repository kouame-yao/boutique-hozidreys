import CartScrenn from '#/components/Screens/client/CartScrenn'
import { allProductFn } from '#/servers/admin/product-server'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/cart')({
  loader: async () => {
    const data = await allProductFn()
    return data
  },
  component: () => {
    const data = Route.useLoaderData()
    return <CartScrenn product={data} />
  },
})
