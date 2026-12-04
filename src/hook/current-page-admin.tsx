import Alerts from '#/components/Screens/admin/Alerts'
import Analytics from '#/components/Screens/admin/Analytics'
import Categorie from '#/components/Screens/admin/Categorie'
import Clients from '#/components/Screens/admin/Clients'
import Dashboad from '#/components/Screens/admin/Dashboad'
import Inventory from '#/components/Screens/admin/Inventory'
import NewProduct from '#/components/Screens/admin/NewProduct'
import Orders from '#/components/Screens/admin/Orders'
import Product from '#/components/Screens/admin/Product'
import { useAllCommande } from '#/hook/admin-query-hook/commande'
import { useAllProd } from '#/hook/admin-query-hook/product'
import { useMemo, useState } from 'react'

export type AdminPage =
  | 'dashboard'
  | 'analytics'
  | 'clients'
  | 'orders'
  | 'inventory'
  | 'alerts'
  | 'products'
  | 'categories'
  | 'new-product'

export function useCurrentPageAdmin() {
  const [pageLayout, setPageLayout] = useState<AdminPage>('dashboard')
  const productsQuery = useAllProd()
  const ordersQuery = useAllCommande()
  const lowStockCount =
    productsQuery.data?.filter(
      (product) =>
        product.stock !== undefined &&
        product.stock <= (product.lowStockThreshold ?? 5),
    ).length ?? 0
  const newOrderCount =
    ordersQuery.data?.filter((order) => order.status === 'Nouvelle').length ?? 0

  const Page = useMemo(
    () =>
      function CurrentAdminPage() {
        switch (pageLayout) {
          case 'analytics':
            return <Analytics />
          case 'clients':
            return <Clients />
          case 'orders':
            return <Orders />
          case 'inventory':
            return <Inventory />
          case 'alerts':
            return <Alerts setPageLayout={setPageLayout} />
          case 'products':
            return <Product setPageLayout={setPageLayout} />
          case 'categories':
            return <Categorie />
          case 'new-product':
            return <NewProduct setPageLayout={setPageLayout} />
          case 'dashboard':
          default:
            return <Dashboad />
        }
      },
    [pageLayout],
  )

  return {
    Page,
    pageLayout,
    setPageLayout,
    alertCount: lowStockCount + newOrderCount,
  }
}
