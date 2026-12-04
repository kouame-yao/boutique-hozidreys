import { useAllCommande } from '#/hook/admin-query-hook/commande'
import { useAdminClients } from '#/hook/admin-query-hook/client'
import { useAllProd } from '#/hook/admin-query-hook/product'
import { useAllCat } from '#/hook/admin-query-hook/categorie'
import { useAuth } from '#/hook/auth'
import type { commandeType } from '#/schema'
import {
  ArrowUpRight,
  Boxes,
  CircleDollarSign,
  ClipboardList,
  UserPlus,
  UserX,
  Users,
} from 'lucide-react'
import { formatPrice } from './adminData'
import { AdminPageHeader, EmptyState, StatusBadge } from './AdminShared'
import { formatDate } from '#/utils/FormatDate'

export default function Dashboad() {
  const ordersQuery = useAllCommande()
  const productsQuery = useAllProd()
  const categoriesQuery = useAllCat()
  const clientsQuery = useAdminClients()
  const { user } = useAuth()
  const orders = ordersQuery.data ?? []
  const products = productsQuery.data ?? []
  const categories = categoriesQuery.data ?? []
  const clients = clientsQuery.data ?? []
  const salesOrders = orders.filter((order) => order.status !== 'Annulée')
  const revenue = salesOrders.reduce((sum, order) => sum + order.amount, 0)
  const bannedClients = clients.filter((client) => client.isBanned).length
  const activeClients = clients.length - bannedClients
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setHours(0, 0, 0, 0)
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)
  const newClientsThisWeek = clients.filter((client) => {
    const createdAt = getAccountCreatedTime(client.created_At)
    return createdAt >= sevenDaysAgo.getTime()
  }).length
  const stockValue = products.reduce(
    (sum, product) => sum + product.price * (product.stock ?? 0),
    0,
  )
  const latestOrders = [...orders].sort(
    (first, second) => getOrderTime(second) - getOrderTime(first),
  ).slice(0, 5)

  const weeklySales = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - (6 - index))
    const nextDay = new Date(date)
    nextDay.setDate(nextDay.getDate() + 1)
    const value = salesOrders
      .filter((order) => {
        const time = getOrderTime(order)
        return time >= date.getTime() && time < nextDay.getTime()
      })
      .reduce((sum, order) => sum + order.amount, 0)
    return {
      day: date.toLocaleDateString('fr-FR', { weekday: 'short' }),
      value,
    }
  })
  const maxSales = Math.max(...weeklySales.map(({ value }) => value), 1)

  const topProducts = new Map<string, { name: string; sold: number; price: number }>()
  for (const order of salesOrders) {
    for (const item of order.items) {
      const current = topProducts.get(item.productId)
      const product = products.find(({ id }) => id === item.productId)
      topProducts.set(item.productId, {
        name: item.productName || product?.name || 'Produit supprimé',
        sold: (current?.sold ?? 0) + item.quantity,
        price: product?.promotionalPrice || product?.price || 0,
      })
    }
  }
  const bestSellers = [...topProducts.values()]
    .sort((first, second) => second.sold - first.sold)
    .slice(0, 3)

  const isLoading =
    ordersQuery.isPending ||
    productsQuery.isPending ||
    categoriesQuery.isPending ||
    clientsQuery.isPending
  const hasError =
    ordersQuery.isError ||
    productsQuery.isError ||
    categoriesQuery.isError ||
    clientsQuery.isError

  return (
    <div className="space-y-7">
      <AdminPageHeader
        eyebrow={new Intl.DateTimeFormat('fr-FR', {
          dateStyle: 'full',
        }).format(new Date())}
        title={`Bonjour, ${user?.name ?? 'administrateur'}`}
        description="Voici les données actuelles de votre boutique."
      />
      {hasError && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          Certaines données du tableau de bord n’ont pas pu être chargées.
        </p>
      )}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Chiffre d’affaires"
          value={isLoading ? '…' : formatPrice(revenue)}
          icon={<CircleDollarSign />}
        />
        <SummaryCard
          label="Commandes"
          value={isLoading ? '…' : String(orders.length)}
          icon={<ClipboardList />}
        />
        <SummaryCard
          label="Produits en boutique"
          value={isLoading ? '…' : String(products.length)}
          icon={<Boxes />}
        />
        <SummaryCard
          label="Clients inscrits"
          value={isLoading ? '…' : String(clients.length)}
          icon={<Users />}
        />
      </section>
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[#302724]">
          Comptes clients
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <SummaryCard
            label="Comptes actifs"
            value={isLoading ? '…' : String(activeClients)}
            icon={<Users />}
          />
          <SummaryCard
            label="Nouvelles inscriptions · 7 jours"
            value={isLoading ? '…' : String(newClientsThisWeek)}
            icon={<UserPlus />}
          />
          <SummaryCard
            label="Comptes bannis"
            value={isLoading ? '…' : String(bannedClients)}
            icon={<UserX />}
          />
        </div>
      </section>
      <section className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <div className="rounded-2xl border border-[#eee8e2] bg-white p-5 sm:p-6">
          <div className="mb-7">
            <h2 className="text-lg font-semibold text-[#302724]">
              Chiffre d’affaires des 7 derniers jours
            </h2>
            <p className="mt-1 text-sm text-[#8d817a]">
              {formatPrice(weeklySales.reduce((sum, day) => sum + day.value, 0))}
            </p>
          </div>
          <div className="flex h-52 items-end justify-between gap-3 border-b border-[#f0ebe6] px-1">
            {weeklySales.map(({ day, value }, index) => (
              <div
                key={`${day}-${index}`}
                title={`${day} : ${formatPrice(value)}`}
                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
              >
                <div
                  className="w-full max-w-10 rounded-t-lg bg-[#c6a18f]"
                  style={{
                    height: `${value ? Math.max((value / maxSales) * 100, 3) : 0}%`,
                  }}
                />
                <span className="pb-2 text-xs capitalize text-[#8d817a]">
                  {day}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-[#eee8e2] bg-white p-5 sm:p-6">
          <h2 className="mb-5 text-lg font-semibold text-[#302724]">
            Meilleures ventes
          </h2>
          {bestSellers.length ? (
            <div className="space-y-4">
              {bestSellers.map((product, index) => (
                <ProductSummary
                  key={product.name}
                  rank={String(index + 1).padStart(2, '0')}
                  name={product.name}
                  sold={`${product.sold} vendu${product.sold > 1 ? 's' : ''}`}
                  price={formatPrice(product.price)}
                />
              ))}
            </div>
          ) : (
            <EmptyState>Aucune vente enregistrée pour le moment.</EmptyState>
          )}
        </div>
      </section>
      <section className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <div className="overflow-hidden rounded-2xl border border-[#eee8e2] bg-white">
          <div className="px-5 py-5 sm:px-6">
            <h2 className="text-lg font-semibold text-[#302724]">
              Commandes récentes
            </h2>
            <p className="mt-1 text-sm text-[#8d817a]">
              Dernières commandes enregistrées
            </p>
          </div>
          {latestOrders.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-[#faf8f6] text-xs uppercase tracking-wide text-[#8d817a]">
                  <tr>
                    <th className="px-6 py-3 font-medium">Cliente</th>
                    <th className="px-6 py-3 font-medium">Date</th>
                    <th className="px-6 py-3 font-medium">Montant</th>
                    <th className="px-6 py-3 font-medium">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f3efeb]">
                  {latestOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="px-6 py-4 font-medium text-[#302724]">
                        {order.customer}
                      </td>
                      <td className="px-6 py-4 text-[#8d817a]">
                        {formatDate(order.created_at)}
                      </td>
                      <td className="px-6 py-4 font-medium text-[#302724]">
                        {formatPrice(order.amount)}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={order.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-5 pb-5">
              <EmptyState>
                {isLoading ? 'Chargement des commandes…' : 'Aucune commande enregistrée.'}
              </EmptyState>
            </div>
          )}
        </div>
        <div className="rounded-2xl border border-[#eee8e2] bg-white p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-[#302724]">
            État du catalogue
          </h2>
          <dl className="mt-5 space-y-4">
            <Metric label="Catégories" value={String(categories.length)} />
            <Metric
              label="Valeur du stock"
              value={formatPrice(stockValue)}
            />
            <Metric
              label="Produits en stock bas"
              value={String(
                products.filter(
                  (product) =>
                    (product.stock ?? 0) <= (product.lowStockThreshold ?? 5),
                ).length,
              )}
            />
          </dl>
        </div>
      </section>
    </div>
  )
}

function getOrderTime(order: commandeType) {
  const createdAt = order.created_at
  if (!createdAt) return 0
  const time =
    createdAt instanceof Date ? createdAt.getTime() : new Date(createdAt).getTime()
  return Number.isNaN(time) ? 0 : time
}

function getAccountCreatedTime(createdAt: Date | undefined) {
  return createdAt instanceof Date ? createdAt.getTime() : 0
}

function SummaryCard({
  label,
  value,
  icon,
}: {
  label: string
  value: string
  icon: React.ReactNode
}) {
  return (
    <article className="rounded-2xl border border-[#eee8e2] bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-[#8d817a]">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-[#302724]">{value}</p>
        </div>
        <span className="flex size-10 items-center justify-center rounded-xl bg-[#f7f0eb] text-[#a87968]">
          {icon}
        </span>
      </div>
      <p className="mt-4 flex items-center gap-1 text-xs text-[#71836d]">
        <ArrowUpRight size={14} />
        Données enregistrées
      </p>
    </article>
  )
}

function ProductSummary({
  rank,
  name,
  sold,
  price,
}: {
  rank: string
  name: string
  sold: string
  price: string
}) {
  return (
    <div className="flex items-center gap-3 border-b border-[#f3efeb] pb-4 last:border-0 last:pb-0">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f7f0eb] text-sm font-semibold text-[#a87968]">
        {rank}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-[#302724]">{name}</p>
        <p className="mt-1 text-xs text-[#8d817a]">{sold}</p>
      </div>
      <span className="text-sm font-semibold text-[#302724]">{price}</span>
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-[#f3efeb] pb-3 last:border-0">
      <dt className="text-sm text-[#8d817a]">{label}</dt>
      <dd className="text-sm font-semibold text-[#302724]">{value}</dd>
    </div>
  )
}
