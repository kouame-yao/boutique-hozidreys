import DeleteDialog from '#/components/DeleteDialog'
import {
  useAllCommande,
  useDeleteCommande,
  useUpdateCommande,
} from '#/hook/admin-query-hook/commande'
import type { commandeType } from '#/schema'
import { CalendarDays, Eye, Search, Trash2 } from 'lucide-react'
import { AdminPageHeader, StatusBadge } from './AdminShared'
import { formatDate } from '#/utils/FormatDate'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

export default function Orders() {
  const allOrder = useAllCommande()
  const commandeData = allOrder.data ?? []
  const updateOrder = useUpdateCommande()
  const deleteOrder = useDeleteCommande()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('Tous les statuts')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [orderToDelete, setOrderToDelete] = useState<commandeType | null>(null)
  const [selectedOrder, setSelectedOrder] = useState<commandeType | null>(
    null,
  )

  useEffect(() => {
    if (!selectedOrder) {
      if (commandeData.length > 0) setSelectedOrder(commandeData[0])
      return
    }

    const refreshedOrder = commandeData.find(
      (order) => order.id === selectedOrder.id,
    )
    if (refreshedOrder && refreshedOrder !== selectedOrder) {
      setSelectedOrder(refreshedOrder)
    } else if (!refreshedOrder) {
      setSelectedOrder(commandeData[0] ?? null)
    }
  }, [commandeData, selectedOrder])

  const countByStatus = (status: commandeType['status']) =>
    commandeData.filter((order) => order.status === status).length
  const filteredOrders = commandeData
    .filter((order) => {
      const searchTerm = search.trim().toLocaleLowerCase()
      const matchesSearch =
        !searchTerm ||
        [order.id, order.customer, order.phone, order.address]
          .filter(Boolean)
          .some((value) => value?.toLocaleLowerCase().includes(searchTerm))
      const matchesStatus =
        statusFilter === 'Tous les statuts' || order.status === statusFilter
      const time = getOrderTime(order)
      const start = dateFrom
        ? new Date(`${dateFrom}T00:00:00`).getTime()
        : Number.NEGATIVE_INFINITY
      const end = dateTo
        ? new Date(`${dateTo}T23:59:59.999`).getTime()
        : Number.POSITIVE_INFINITY
      return matchesSearch && matchesStatus && time >= start && time <= end
    })
    .sort((first, second) => getOrderTime(second) - getOrderTime(first))

  const changeOrderStatus = (order: commandeType, status: commandeType['status']) => {
    if (!order.id || order.status === status || order.status === 'Livrée') return
    updateOrder.mutate(
      { id: order.id, status },
      {
        onSuccess: () => {
          setSelectedOrder((current) =>
            current && current.id === order.id
              ? { ...current, status }
              : current,
          )
          toast.success(`Commande ${order.id} mise à jour`)
        },
        onError: (error) => {
          toast.error('Impossible de modifier le statut.', {
            description: error.message,
          })
        },
      },
    )
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="VENTES & EXPÉDITION"
        title="Gestion des commandes"
        description="Consultez les commandes et suivez leur préparation."
      />
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatusCard label="Nouvelle" count={countByStatus('Nouvelle')} />
        <StatusCard label="En préparation" count={countByStatus('En préparation')} />
        <StatusCard label="En livraison" count={countByStatus('En livraison')} />
        <StatusCard label="Livrée" count={countByStatus('Livrée')} />
        <StatusCard label="Annulée" count={countByStatus('Annulée')} />
      </section>
      <section className="overflow-hidden rounded-2xl border border-[#eee8e2] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#f3efeb] p-4 xl:flex-row xl:items-center xl:justify-between sm:p-5">
          <div className="relative w-full xl:max-w-xs">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a99c94]"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Rechercher une commande"
              placeholder="N° commande, cliente, téléphone..."
              className="w-full rounded-xl border border-[#eee8e2] py-2.5 pl-10 pr-3 text-sm outline-none"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filtrer par statut"
              className="rounded-xl border border-[#eee8e2] bg-white px-3 py-2.5 text-sm text-[#625650]"
            >
              <option>Tous les statuts</option>
              <option>Nouvelle</option>
              <option>En préparation</option>
              <option>En livraison</option>
              <option>Livrée</option>
              <option>Annulée</option>
            </select>
            <label className="flex items-center gap-2 rounded-xl border border-[#eee8e2] px-3 text-xs text-[#8d817a]">
              <CalendarDays size={15} />
              <span>Du</span>
              <input
                value={dateFrom}
                onChange={(event) => setDateFrom(event.target.value)}
                aria-label="Date de début"
                type="date"
                className="min-w-0 py-2 text-sm text-[#302724]"
              />
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-[#eee8e2] px-3 text-xs text-[#8d817a]">
              <span>Au</span>
              <input
                value={dateTo}
                onChange={(event) => setDateTo(event.target.value)}
                aria-label="Date de fin"
                type="date"
                className="min-w-0 py-2 text-sm text-[#302724]"
              />
            </label>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-245 text-left text-sm">
            <thead className="bg-[#faf8f6] text-xs uppercase tracking-wide text-[#8d817a]">
              <tr>
                <th className="px-5 py-3 font-medium">Commande</th>
                <th className="px-5 py-3 font-medium">Cliente</th>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Articles</th>
                <th className="px-5 py-3 font-medium">Montant</th>
                <th className="px-5 py-3 font-medium">Statut</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f3efeb]">
              {filteredOrders.map((order) => (
                <OrderRow
                  key={order.id}
                  order={order}
                  onView={() => setSelectedOrder(order)}
                  onStatusChange={(status) => changeOrderStatus(order, status)}
                  onDelete={() => setOrderToDelete(order)}
                  isUpdating={updateOrder.isPending || deleteOrder.isPending}
                />
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-[#f3efeb] px-5 py-3 text-xs text-[#8d817a]">
          {allOrder.isPending
            ? 'Chargement des commandes…'
            : allOrder.isError
              ? 'Erreur lors du chargement des commandes.'
              : `${filteredOrders.length} commande${filteredOrders.length > 1 ? 's' : ''} affichée${filteredOrders.length > 1 ? 's' : ''}`}
        </p>
      </section>
      <section className="rounded-2xl border border-[#eee8e2] bg-white p-5">
        <h2 className="font-semibold text-[#302724]">Aperçu du détail</h2>
        {selectedOrder ? (
          <>
            <p className="mt-1 text-sm text-[#8d817a]">
              Commande {selectedOrder.id}
            </p>
            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              <div className="rounded-xl bg-[#faf8f6] p-4">
                <p className="text-xs text-[#8d817a]">Cliente</p>
                <p className="mt-1 font-medium text-[#302724]">
                  {selectedOrder.customer}
                </p>
                <p className="mt-1 text-sm text-[#71655e]">
                  {selectedOrder.phone}
                </p>
                <p className="mt-3 text-xs text-[#8d817a]">Adresse</p>
                <p className="mt-1 text-sm text-[#71655e]">
                  {selectedOrder.address}
                </p>
              </div>
              <div className="rounded-xl bg-[#faf8f6] p-4">
                <p className="text-xs text-[#8d817a]">Suivi</p>
                <div className="mt-2">
                  <StatusBadge status={selectedOrder.status} />
                </div>
                <p className="mt-3 text-sm text-[#71655e]">
                  Paiement : {selectedOrder.paymentMethod || 'À la livraison'}
                </p>
                <p className="mt-2 text-sm text-[#71655e]">
                  Date :{' '}
                  {selectedOrder.created_at
                    ? formatDate(selectedOrder.created_at)
                    : formatDate(undefined)}
                </p>
              </div>
              <div className="rounded-xl bg-[#faf8f6] p-4">
                <p className="text-xs text-[#8d817a]">Articles</p>
                <div className="mt-2 space-y-2">
                  {selectedOrder.items.map((item, index) => (
                    <div
                      key={`${item.productId}-${index}`}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="text-[#71655e]">{item.productName}</span>
                      <span className="font-medium text-[#302724]">
                        x{item.quantity}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-right text-lg font-semibold text-[#302724]">
                  {selectedOrder.amount.toLocaleString('fr-FR')} FCFA
                </p>
              </div>
            </div>
          </>
        ) : (
          <p className="mt-4 rounded-xl bg-[#faf8f6] p-4 text-sm text-[#8d817a]">
            {allOrder.isPending
              ? 'Chargement des commandes…'
              : 'Sélectionnez une commande avec l’icône œil pour afficher ses détails.'}
          </p>
        )}
      </section>
      {orderToDelete && (
        <DeleteDialog
          isOpen
          title="Supprimer la commande"
          description={`Supprimer définitivement la commande ${orderToDelete.id} ?`}
          warningMessage="Les articles déjà déduits du stock seront remis en stock."
          onConfirm={() => {
            if (!orderToDelete.id) return
            deleteOrder.mutate(orderToDelete.id, {
              onSuccess: () => {
                toast.success('Commande supprimée.')
                setOrderToDelete(null)
                setSelectedOrder((current) =>
                  current?.id === orderToDelete.id ? null : current,
                )
              },
              onError: (error) => {
                toast.error('Impossible de supprimer la commande.', {
                  description: error.message,
                })
              },
            })
          }}
          onCancel={() => setOrderToDelete(null)}
          loading={deleteOrder.isPending}
        />
      )}
    </div>
  )
}

function StatusCard({ label, count }: { label: string; count: number }) {
  return (
    <article className="rounded-2xl border border-[#eee8e2] bg-white p-4">
      <p className="text-xs text-[#8d817a]">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-[#302724]">{count}</p>
    </article>
  )
}

function OrderRow({
  order,
  onView,
  onStatusChange,
  onDelete,
  isUpdating,
}: {
  order: commandeType
  onView: () => void
  onStatusChange: (status: commandeType['status']) => void
  onDelete: () => void
  isUpdating: boolean
}) {
  return (
    <tr>
      <td className="px-5 py-4 font-medium text-[#302724]">{order.id}</td>
      <td className="px-5 py-4">
        <p className="font-medium text-[#302724]">{order.customer}</p>
        <p className="mt-1 text-xs text-[#8d817a]">{order.phone}</p>
      </td>
      <td className="px-5 py-4 text-[#625650]">
        {order.created_at
          ? formatDate(order.created_at)
          : formatDate(undefined)}
      </td>
      <td className="px-5 py-4 text-[#625650]">
        {order.items.reduce((sum, item) => sum + item.quantity, 0)}
      </td>
      <td className="px-5 py-4 font-medium text-[#302724]">
        {order.amount.toLocaleString('fr-FR')} FCFA
      </td>
      <td className="px-5 py-4">
        <StatusBadge status={order.status} />
      </td>
      <td className="px-5 py-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={`Voir ${order.id}`}
            onClick={onView}
            className="rounded-lg border border-[#eee8e2] p-2 text-[#71655e]"
          >
            <Eye size={16} />
          </button>
          <select
            value={order.status}
            onChange={(event) =>
              onStatusChange(event.target.value as commandeType['status'])
            }
            disabled={isUpdating || order.status === 'Livrée'}
            aria-label={`Statut ${order.id}`}
            title={
              order.status === 'Livrée'
                ? 'Une commande livrée ne peut plus changer de statut.'
                : undefined
            }
            className="max-w-40 rounded-lg border border-[#eee8e2] bg-white px-2 py-2 text-xs"
          >
            <option value="Nouvelle">Nouvelle</option>
            <option value="En préparation">En préparation</option>
            <option value="En livraison">En livraison</option>
            <option value="Livrée">Livrée</option>
            <option value="Annulée">Annulée</option>
          </select>
          <button
            type="button"
            aria-label={`Supprimer la commande ${order.id}`}
            onClick={onDelete}
            disabled={isUpdating}
            className="rounded-lg p-2 text-[#a99c94] hover:bg-[#fbefed] hover:text-[#b05d54] disabled:opacity-50"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </td>
    </tr>
  )
}

function getOrderTime(order: commandeType) {
  const createdAt = order.created_at
  if (!createdAt) return 0
  const time =
    createdAt instanceof Date
      ? createdAt.getTime()
      : new Date(String(createdAt)).getTime()
  return Number.isNaN(time) ? 0 : time
}
