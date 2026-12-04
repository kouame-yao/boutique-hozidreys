import DeliveryScreen from '#/components/Screens/client/DeliveryScreen'
import { publicAllProductFn } from '#/servers/catalog-server'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/delivery')({
  loader: async () => {
    const data = await publicAllProductFn()
    return data
  },
  component: () => {
    const data = Route.useLoaderData()
    return <DeliveryScreen product={data} />
  },
})
