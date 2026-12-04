import { useAllCommande } from '#/hook/admin-query-hook/commande'
import { useAllProd } from '#/hook/admin-query-hook/product'
import type { AdminPage } from '#/hook/current-page-admin'
import { formatPrice } from './adminData'
import { AdminPageHeader, EmptyState } from './AdminShared'
import { formatDate } from '#/utils/FormatDate'
import { AlertTriangle, Bell, Package, ShoppingBag } from 'lucide-react'
import { useState } from 'react'

export default function Alerts({
  setPageLayout,
}: {
  setPageLayout: (page: AdminPage) => void
}) {
  const productsQuery = useAllProd()
  const ordersQuery = useAllCommande()
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<string>>(
    () => new Set(),
  )
  const products = productsQuery.data ?? []
  const orders = ordersQuery.data ?? []
  const lowStockProducts = products.filter(
    (product) =>
      (product.stock ?? 0) <= (product.lowStockThreshold ?? 5),
  )
  const newOrders = orders.filter((order) => order.status === 'Nouvelle')
  const visibleLowStock = lowStockProducts.filter(
    (product) => !dismissedAlerts.has(`product:${product.id}`),
  )
  const visibleOrders = newOrders.filter(
    (order) => !dismissedAlerts.has(`order:${order.id}`),
  )
  const loading = productsQuery.isPending || ordersQuery.isPending
  const hasError = productsQuery.isError || ordersQuery.isError

  const dismiss = (key: string) => {
    setDismissedAlerts((current) => new Set(current).add(key))
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="CENTRE DE NOTIFICATIONS"
        title="Alertes de la boutique"
        description="Stocks faibles et commandes à traiter, calculés depuis vos données."
      />
      {hasError && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          Certaines alertes n’ont pas pu être chargées.
        </p>
      )}
      <section className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Alertes actives"
          value={loading ? '…' : String(visibleLowStock.length + visibleOrders.length)}
          detail="Stocks faibles et commandes nouvelles"
        />
        <SummaryCard
          label="Stocks à vérifier"
          value={loading ? '…' : String(lowStockProducts.length)}
          detail="Au seuil d’alerte ou en dessous"
        />
        <SummaryCard
          label="Commandes nouvelles"
          value={loading ? '…' : String(newOrders.length)}
          detail="À préparer ou confirmer"
        />
      </section>
      <section className="overflow-hidden rounded-2xl border border-[#eee8e2] bg-white">
        <div className="flex items-center gap-3 border-b border-[#f3efeb] px-5 py-5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-[#f7f0eb] text-[#a87968]">
            <Bell size={18} />
          </span>
          <div>
            <h2 className="font-semibold text-[#302724]">À traiter</h2>
            <p className="mt-1 text-xs text-[#8d817a]">
              Les alertes masquées réapparaîtront à la prochaine ouverture.
            </p>
          </div>
        </div>
        {loading ? (
          <p className="p-5 text-sm text-[#8d817a]">Chargement des alertes…</p>
        ) : visibleLowStock.length === 0 && visibleOrders.length === 0 ? (
          <div className="p-5">
            <EmptyState>Aucune alerte à traiter pour le moment.</EmptyState>
          </div>
        ) : (
          <div className="divide-y divide-[#f3efeb]">
            {visibleLowStock.map((product) => {
              const outOfStock = (product.stock ?? 0) <= 0
              const key = `product:${product.id}`
              return (
                <article
                  key={key}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start"
                >
                  <span
                    className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                      outOfStock
                        ? 'bg-[#fbefed] text-[#b05d54]'
                        : 'bg-[#fbf2df] text-[#9a7436]'
                    }`}
                  >
                    <AlertTriangle size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-[#302724]">
                        {outOfStock ? 'Rupture de stock' : 'Stock faible'} :{' '}
                        {product.name}
                      </h3>
                      <span className="rounded-full bg-[#fbefed] px-2.5 py-1 text-[11px] font-medium text-[#ad625a]">
                        {product.stock ?? 0} / {product.lowStockThreshold ?? 5}{' '}
                        unités
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-6 text-[#8d817a]">
                      Seuil défini : {product.lowStockThreshold ?? 5} unités.
                      Prix actuel : {formatPrice(product.price)}.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setPageLayout('inventory')}
                        className="rounded-lg bg-[#302724] px-3 py-2 text-xs font-medium text-white"
                      >
                        <Package className="mr-1 inline" size={14} />
                        Gérer le stock
                      </button>
                      <button
                        type="button"
                        onClick={() => dismiss(key)}
                        className="rounded-lg border border-[#eee8e2] px-3 py-2 text-xs font-medium text-[#71655e]"
                      >
                        Masquer
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
            {visibleOrders.map((order) => {
              const key = `order:${order.id}`
              return (
                <article
                  key={key}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f7f0eb] text-[#a87968]">
                    <ShoppingBag size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-[#302724]">
                      Nouvelle commande · {order.customer}
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-[#8d817a]">
                      {order.items.length} article(s) · {formatPrice(order.amount)} ·{' '}
                      {formatDate(order.created_at)}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setPageLayout('orders')}
                        className="rounded-lg bg-[#302724] px-3 py-2 text-xs font-medium text-white"
                      >
                        Gérer les commandes
                      </button>
                      <button
                        type="button"
                        onClick={() => dismiss(key)}
                        className="rounded-lg border border-[#eee8e2] px-3 py-2 text-xs font-medium text-[#71655e]"
                      >
                        Masquer
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

function SummaryCard({
  label,
  value,
  detail,
}: {
  label: string
  value: string
  detail: string
}) {
  return (
    <article className="rounded-2xl border border-[#eee8e2] bg-white p-5">
      <p className="text-sm text-[#8d817a]">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-[#302724]">{value}</p>
      <p className="mt-2 text-xs text-[#a99c94]">{detail}</p>
    </article>
  )
}
