import DeliveryScreen from '#/components/Screens/client/DeliveryScreen'
import { allProductFn } from '#/servers/admin/product-server'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/delivery')({
  loader: async () => {
    const data = await allProductFn()
    return data
  },
  component: () => {
    const data = Route.useLoaderData()
    return <DeliveryScreen product={data} />
  },
})
