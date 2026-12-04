import { useAllCommande } from '#/hook/admin-query-hook/commande'
import { useAdminClients } from '#/hook/admin-query-hook/client'
import { useAllProd } from '#/hook/admin-query-hook/product'
import type { commandeType } from '#/schema'
import { formatDate } from '#/utils/FormatDate'
import {
  BarChart3,
  CalendarDays,
  CircleDollarSign,
  Package,
  ShoppingBag,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { formatPrice } from './adminData'
import { AdminPageHeader, EmptyState } from './AdminShared'

const periods = [7, 30, 90] as const
const statuses: commandeType['status'][] = [
  'Livrée',
  'En préparation',
  'En livraison',
  'Nouvelle',
  'Annulée',
]

export default function Analytics() {
  const [period, setPeriod] = useState<(typeof periods)[number]>(30)
  const ordersQuery = useAllCommande()
  const productsQuery = useAllProd()
  const clientsQuery = useAdminClients()
  const orders = ordersQuery.data ?? []
  const products = productsQuery.data ?? []
  const clients = clientsQuery.data ?? []

  const rangeStart = new Date()
  rangeStart.setHours(0, 0, 0, 0)
  rangeStart.setDate(rangeStart.getDate() - period + 1)

  const periodOrders = orders.filter((order) => {
    const orderTime = getOrderTime(order)
    return orderTime >= rangeStart.getTime()
  })
  const salesOrders = periodOrders.filter((order) => order.status !== 'Annulée')
  const revenue = salesOrders.reduce((sum, order) => sum + order.amount, 0)
  const customerCount = new Set(
    salesOrders.map((order) => order.customer.trim().toLocaleLowerCase()),
  ).size
  const newClients = clients.filter(
    (client) => getDateTime(client.created_At) >= rangeStart.getTime(),
  ).length
  const activeClients = clients.filter((client) => !client.isBanned).length
  const bannedClients = clients.length - activeClients
  const averageBasket = salesOrders.length ? revenue / salesOrders.length : 0
  const stockValue = products.reduce(
    (sum, product) => sum + product.price * (product.stock ?? 0),
    0,
  )

  const bucketCount = period === 7 ? 7 : 5
  const bucketSize = (period * 24 * 60 * 60 * 1000) / bucketCount
  const chartBuckets = Array.from({ length: bucketCount }, (_, index) => {
    const start = new Date(rangeStart.getTime() + bucketSize * index)
    const end = new Date(rangeStart.getTime() + bucketSize * (index + 1))
    const value = salesOrders
      .filter((order) => {
        const orderTime = getOrderTime(order)
        return orderTime >= start.getTime() && orderTime < end.getTime()
      })
      .reduce((sum, order) => sum + order.amount, 0)
    const label =
      period === 7
        ? start.toLocaleDateString('fr-FR', { weekday: 'short' })
        : `${start.getDate()} ${start.toLocaleDateString('fr-FR', { month: 'short' })}`

    return { label, value }
  })
  const maxRevenue = Math.max(...chartBuckets.map(({ value }) => value), 1)

  const productSales = new Map<string, { name: string; quantity: number }>()
  for (const order of salesOrders) {
    for (const item of order.items) {
      const current = productSales.get(item.productId)
      productSales.set(item.productId, {
        name:
          item.productName ||
          products.find((product) => product.id === item.productId)?.name ||
          'Produit supprimé',
        quantity: (current?.quantity ?? 0) + item.quantity,
      })
    }
  }
  const bestSellers = [...productSales.values()]
    .sort((first, second) => second.quantity - first.quantity)
    .slice(0, 5)

  const loading =
    ordersQuery.isPending || productsQuery.isPending || clientsQuery.isPending
  const error =
    ordersQuery.isError || productsQuery.isError || clientsQuery.isError

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="PERFORMANCE"
        title="Analyses & statistiques"
        description="Indicateurs calculés à partir des commandes et du stock enregistrés."
        action={
          <label className="flex items-center gap-2 rounded-xl border border-[#eee8e2] bg-white px-4 py-3 text-sm text-[#625650]">
            <CalendarDays size={16} />
            <select
              value={period}
              onChange={(event) =>
                setPeriod(Number(event.target.value) as (typeof periods)[number])
              }
              className="bg-transparent outline-none"
            >
              <option value={7}>7 derniers jours</option>
              <option value={30}>30 derniers jours</option>
              <option value={90}>90 derniers jours</option>
            </select>
          </label>
        }
      />
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          Les données analytiques n’ont pas pu être chargées.
        </p>
      )}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          label="Chiffre d’affaires"
          value={loading ? '…' : formatPrice(revenue)}
          icon={<CircleDollarSign />}
          detail={`Sur ${period} jours`}
        />
        <Metric
          label="Commandes"
          value={loading ? '…' : String(salesOrders.length)}
          icon={<ShoppingBag />}
          detail="Hors commandes annulées"
        />
        <Metric
          label="Panier moyen"
          value={loading ? '…' : formatPrice(averageBasket)}
          icon={<BarChart3 />}
          detail="Par commande non annulée"
        />
        <Metric
          label="Clientes ayant commandé"
          value={loading ? '…' : String(customerCount)}
          icon={<Users />}
          detail="Clientes distinctes sur la période"
        />
      </section>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Metric
          label="Clients inscrits"
          value={loading ? '…' : String(clients.length)}
          icon={<Users />}
          detail="Comptes clients enregistrés"
        />
        <Metric
          label="Nouvelles inscriptions"
          value={loading ? '…' : String(newClients)}
          icon={<Users />}
          detail={`Sur les ${period} derniers jours`}
        />
        <Metric
          label="Comptes bannis"
          value={loading ? '…' : String(bannedClients)}
          icon={<Users />}
          detail={`${activeClients} comptes actifs`}
        />
      </section>
      <section className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="rounded-2xl border border-[#eee8e2] bg-white p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-[#302724]">
            Évolution des ventes
          </h2>
          <p className="mt-1 text-sm text-[#8d817a]">
            Chiffre d’affaires par période · {formatPrice(revenue)}
          </p>
          <div className="mt-8 flex h-64 items-end justify-around gap-4 border-b border-[#f0ebe6]">
            {chartBuckets.map(({ label, value }, index) => (
              <div
                key={`${label}-${index}`}
                title={`${label} : ${formatPrice(value)}`}
                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
              >
                <div
                  className="w-full max-w-14 rounded-t-lg bg-[#c6a18f]"
                  style={{
                    height: `${value ? Math.max((value / maxRevenue) * 100, 3) : 0}%`,
                  }}
                />
                <span className="pb-2 text-center text-xs capitalize text-[#8d817a]">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-[#eee8e2] bg-white p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-[#302724]">
            Répartition des commandes
          </h2>
          <div className="mt-6 space-y-5">
            {statuses.map((status) => {
              const count = periodOrders.filter(
                (order) => order.status === status,
              ).length
              const percentage = periodOrders.length
                ? Math.round((count / periodOrders.length) * 100)
                : 0
              return (
                <Progress
                  key={status}
                  label={status}
                  value={`${count} commande${count > 1 ? 's' : ''}`}
                  percent={percentage}
                />
              )
            })}
          </div>
        </div>
      </section>
      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#eee8e2] bg-white p-5">
          <h2 className="mb-4 text-lg font-semibold text-[#302724]">
            Produits les plus vendus
          </h2>
          {bestSellers.length ? (
            bestSellers.map(({ name, quantity }) => (
              <ProductRow key={name} name={name} quantity={quantity} />
            ))
          ) : (
            <EmptyState>
              {loading ? 'Chargement des ventes…' : 'Aucune vente sur cette période.'}
            </EmptyState>
          )}
        </div>
        <div className="rounded-2xl border border-[#eee8e2] bg-white p-5">
          <h2 className="mb-4 text-lg font-semibold text-[#302724]">
            Valeur du stock
          </h2>
          <div className="flex items-center gap-4 rounded-xl bg-[#faf8f6] p-5">
            <Package className="text-[#a87968]" size={28} />
            <div>
              <p className="text-2xl font-semibold text-[#302724]">
                {loading ? '…' : formatPrice(stockValue)}
              </p>
              <p className="mt-1 text-sm text-[#8d817a]">
                Valeur au prix courant des unités disponibles
              </p>
            </div>
          </div>
          <p className="mt-4 text-xs text-[#8d817a]">
            Période analysée : {formatDate(rangeStart)} au {formatDate(new Date())}
          </p>
        </div>
      </section>
    </div>
  )
}

function getOrderTime(order: commandeType) {
  const createdAt = order.created_at
  if (!createdAt) return 0
  const time =
    createdAt instanceof Date ? createdAt.getTime() : new Date(String(createdAt)).getTime()
  return Number.isNaN(time) ? 0 : time
}

function getDateTime(date: Date | string | number | undefined) {
  if (!date) return 0
  const time = date instanceof Date ? date.getTime() : new Date(date).getTime()
  return Number.isNaN(time) ? 0 : time
}

function Metric({
  label,
  value,
  icon,
  detail,
}: {
  label: string
  value: string
  icon: React.ReactNode
  detail: string
}) {
  return (
    <article className="rounded-2xl border border-[#eee8e2] bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-[#8d817a]">{label}</p>
          <p className="mt-2 text-xl font-semibold text-[#302724]">{value}</p>
        </div>
        <span className="flex size-10 items-center justify-center rounded-xl bg-[#f7f0eb] text-[#a87968]">
          {icon}
        </span>
      </div>
      <p className="mt-4 text-xs text-[#71836d]">{detail}</p>
    </article>
  )
}

function Progress({
  label,
  value,
  percent,
}: {
  label: string
  value: string
  percent: number
}) {
  return (
    <div>
      <div className="mb-2 flex justify-between text-sm">
        <span className="font-medium text-[#302724]">{label}</span>
        <span className="text-[#8d817a]">{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[#f3efeb]">
        <div
          className="h-full rounded-full bg-[#c6a18f]"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}

function ProductRow({ name, quantity }: { name: string; quantity: number }) {
  return (
    <div className="flex items-center justify-between border-b border-[#f3efeb] py-3 last:border-0">
      <span className="text-sm font-medium text-[#302724]">{name}</span>
      <span className="text-sm text-[#8d817a]">{quantity} unités</span>
    </div>
  )
}
