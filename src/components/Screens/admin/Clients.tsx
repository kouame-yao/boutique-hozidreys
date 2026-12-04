import { useAdminClients, useSetClientBanned } from '#/hook/admin-query-hook/client'
import { useAllCommande } from '#/hook/admin-query-hook/commande'
import type { UserCurrentType, commandeType } from '#/schema'
import { formatDate } from '#/utils/FormatDate'
import {
  Ban,
  Eye,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { formatPrice } from './adminData'
import { AdminPageHeader, EmptyState, StatusBadge } from './AdminShared'

export default function Clients() {
  const [search, setSearch] = useState('')
  const [selectedClient, setSelectedClient] = useState<UserCurrentType | null>(
    null,
  )
  const [clientToBan, setClientToBan] = useState<UserCurrentType | null>(null)
  const clientsQuery = useAdminClients()
  const ordersQuery = useAllCommande()
  const banMutation = useSetClientBanned()
  const clients = clientsQuery.data ?? []
  const orders = ordersQuery.data ?? []

  const filteredClients = useMemo(() => {
    const searchTerm = search.trim().toLocaleLowerCase()
    return [...clients]
      .filter((client) => {
        const searchableText =
          `${client.name} ${client.email ?? ''} ${client.tel ?? ''}`.toLocaleLowerCase()
        return !searchTerm || searchableText.includes(searchTerm)
      })
      .sort((first, second) => getDateTime(second.created_At) - getDateTime(first.created_At))
  }, [clients, search])

  const handleBanClient = async () => {
    if (!clientToBan) return
    try {
      await banMutation.mutateAsync({
        clientId: clientToBan.id,
        isBanned: true,
      })
      toast.success(`${clientToBan.name} a été banni(e).`)
      setClientToBan(null)
    } catch (error) {
      toast.error('Impossible de bannir ce compte.', {
        description: error instanceof Error ? error.message : 'Erreur inconnue.',
      })
    }
  }

  const handleUnbanClient = async (client: UserCurrentType) => {
    try {
      await banMutation.mutateAsync({
        clientId: client.id,
        isBanned: false,
      })
      setSelectedClient((current) =>
        current?.id === client.id ? { ...current, isBanned: false } : current,
      )
      toast.success(`${client.name} peut de nouveau se connecter.`)
    } catch (error) {
      toast.error('Impossible de réactiver ce compte.', {
        description: error instanceof Error ? error.message : 'Erreur inconnue.',
      })
    }
  }

  const activeClientCount = clients.filter((client) => !client.isBanned).length
  const bannedClientCount = clients.length - activeClientCount

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="RELATION CLIENT"
        title="Clients inscrits"
        description="Consultez les profils, les commandes et l’état des comptes clients."
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <ClientCount label="Clients inscrits" value={clients.length} />
        <ClientCount label="Comptes actifs" value={activeClientCount} />
        <ClientCount label="Comptes bannis" value={bannedClientCount} />
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#eee8e2] bg-white">
        <div className="border-b border-[#f3efeb] p-4 sm:p-5">
          <div className="relative w-full sm:max-w-md">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a99c94]"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Rechercher un client"
              placeholder="Nom, e-mail ou téléphone..."
              className="w-full rounded-xl border border-[#eee8e2] py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#c6a18f]"
            />
          </div>
        </div>

        {clientsQuery.isPending ? (
          <p className="p-5 text-sm text-[#8d817a]">Chargement des clients…</p>
        ) : clientsQuery.isError ? (
          <p role="alert" className="p-5 text-sm text-red-700">
            Impossible de charger les clients. Veuillez réessayer.
          </p>
        ) : filteredClients.length === 0 ? (
          <div className="p-5">
            <EmptyState>
              {clients.length
                ? 'Aucun client ne correspond à cette recherche.'
                : 'Aucun client inscrit pour le moment.'}
            </EmptyState>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#faf8f6] text-xs uppercase tracking-wide text-[#8d817a]">
                <tr>
                  <th className="px-5 py-3 font-medium">Client</th>
                  <th className="px-5 py-3 font-medium">Téléphone</th>
                  <th className="px-5 py-3 font-medium">Inscription</th>
                  <th className="px-5 py-3 font-medium">Compte</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f3efeb]">
                {filteredClients.map((client) => (
                  <tr key={client.id}>
                    <td className="px-5 py-4">
                      <p className="font-medium text-[#302724]">{client.name}</p>
                      <p className="mt-1 text-xs text-[#8d817a]">
                        {client.email ?? 'E-mail non renseigné'}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-[#625650]">
                      {client.tel || 'Non renseigné'}
                    </td>
                    <td className="px-5 py-4 text-[#625650]">
                      {formatDate(client.created_At)}
                    </td>
                    <td className="px-5 py-4">
                      <AccountStatus isBanned={client.isBanned === true} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedClient(client)}
                          aria-label={`Voir les détails de ${client.name}`}
                          title="Voir le profil et les commandes"
                          className="rounded-lg p-2 text-[#71655e] hover:bg-[#f7f0eb]"
                        >
                          <Eye size={16} />
                        </button>
                        {client.isBanned ? (
                          <button
                            type="button"
                            onClick={() => void handleUnbanClient(client)}
                            disabled={banMutation.isPending}
                            aria-label={`Réactiver le compte de ${client.name}`}
                            title="Réactiver le compte"
                            className="rounded-lg p-2 text-[#5b7655] hover:bg-[#edf4eb] disabled:opacity-50"
                          >
                            <ShieldCheck size={16} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setClientToBan(client)}
                            aria-label={`Bannir ${client.name}`}
                            title="Bannir ce client"
                            className="rounded-lg p-2 text-[#a99c94] hover:bg-[#fbefed] hover:text-[#ad625a]"
                          >
                            <Ban size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedClient && (
        <ClientDetails
          client={selectedClient}
          orders={orders.filter((order) => order.author === selectedClient.id)}
          ordersUnavailable={ordersQuery.isError}
          ordersLoading={ordersQuery.isPending}
          close={() => setSelectedClient(null)}
        />
      )}

      {clientToBan && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="ban-client-title"
          className="fixed inset-0 z-50 grid place-items-center bg-[#302724]/40 p-4"
        >
          <section className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#fbefed] text-[#ad625a]">
                <Ban size={19} />
              </span>
              <div>
                <h2
                  id="ban-client-title"
                  className="font-semibold text-[#302724]"
                >
                  Bannir {clientToBan.name} ?
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#71655e]">
                  Ce compte ne pourra plus se connecter ni utiliser les
                  fonctionnalités réservées aux clients. Tu pourras le
                  réactiver plus tard.
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={banMutation.isPending}
                onClick={() => setClientToBan(null)}
                className="rounded-xl border border-[#eee8e2] px-4 py-2.5 text-sm text-[#625650]"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={banMutation.isPending}
                onClick={() => void handleBanClient()}
                className="rounded-xl bg-[#ad625a] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
              >
                {banMutation.isPending ? 'Bannissement…' : 'Bannir le compte'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

function ClientDetails({
  client,
  orders,
  ordersUnavailable,
  ordersLoading,
  close,
}: {
  client: UserCurrentType
  orders: commandeType[]
  ordersUnavailable: boolean
  ordersLoading: boolean
  close: () => void
}) {
  const recentOrders = [...orders].sort(
    (first, second) => getDateTime(second.created_at) - getDateTime(first.created_at),
  )
  const totalOrders = orders.filter((order) => order.status !== 'Annulée').length
  const orderTotal = orders
    .filter((order) => order.status !== 'Annulée')
    .reduce((sum, order) => sum + order.amount, 0)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="client-details-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close()
      }}
      className="fixed inset-0 z-50 grid place-items-center bg-[#302724]/40 p-4"
    >
      <section className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a87968]">
              Profil client
            </p>
            <h2
              id="client-details-title"
              className="mt-1 text-xl font-semibold text-[#302724]"
            >
              {client.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Fermer les détails du client"
            className="rounded-lg p-2 text-[#71655e] hover:bg-[#f7f0eb]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <ClientInfo icon={<Mail size={16} />} label="E-mail">
            {client.email || 'Non renseigné'}
          </ClientInfo>
          <ClientInfo icon={<Phone size={16} />} label="Téléphone">
            {client.tel || 'Non renseigné'}
          </ClientInfo>
          <ClientInfo icon={<MapPin size={16} />} label="Adresse de livraison">
            {client.adresseLivraison || 'Non renseignée'}
          </ClientInfo>
          <ClientInfo icon={<UserRound size={16} />} label="Identifiant client">
            <span className="break-all">{client.id}</span>
          </ClientInfo>
          <ClientInfo label="Inscription">
            {formatDate(client.created_At)}
          </ClientInfo>
          <ClientInfo label="Dernière modification">
            {formatDate(client.update_At)}
          </ClientInfo>
          <ClientInfo label="Statut du compte">
            <AccountStatus isBanned={client.isBanned === true} />
          </ClientInfo>
        </div>

        <section className="mt-6 rounded-xl bg-[#faf8f6] p-4">
          <h3 className="font-semibold text-[#302724]">Activité des commandes</h3>
          {ordersUnavailable ? (
            <p className="mt-2 text-sm text-[#8d817a]">
              L’historique des commandes n’est pas disponible.
            </p>
          ) : ordersLoading ? (
            <p className="mt-2 text-sm text-[#8d817a]">
              Chargement de l’historique des commandes…
            </p>
          ) : (
            <>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <p className="text-sm text-[#71655e]">
                  Commandes non annulées :{' '}
                  <strong className="text-[#302724]">{totalOrders}</strong>
                </p>
                <p className="text-sm text-[#71655e]">
                  Montant total :{' '}
                  <strong className="text-[#302724]">
                    {formatPrice(orderTotal)}
                  </strong>
                </p>
              </div>
              {recentOrders.length ? (
                <div className="mt-4 divide-y divide-[#eee8e2]">
                  {recentOrders.slice(0, 5).map((order) => (
                    <div
                      key={order.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-[#302724]">
                          {order.id ?? 'Commande'}
                        </p>
                        <p className="text-xs text-[#8d817a]">
                          {formatDate(order.created_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={order.status} />
                        <span className="font-medium text-[#302724]">
                          {formatPrice(order.amount)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-[#8d817a]">
                  Aucune commande associée à ce compte.
                </p>
              )}
            </>
          )}
        </section>

        <div className="mt-5 flex justify-end border-t border-[#f3efeb] pt-4">
          <button
            type="button"
            onClick={close}
            className="rounded-xl bg-[#302724] px-4 py-2.5 text-sm font-medium text-white"
          >
            Fermer
          </button>
        </div>
      </section>
    </div>
  )
}

function ClientInfo({
  icon,
  label,
  children,
}: {
  icon?: React.ReactNode
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-xl border border-[#eee8e2] p-3">
      <p className="flex items-center gap-2 text-xs text-[#8d817a]">
        {icon}
        {label}
      </p>
      <div className="mt-1 text-sm font-medium text-[#302724]">{children}</div>
    </div>
  )
}

function AccountStatus({ isBanned }: { isBanned: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
        isBanned
          ? 'bg-[#fbefed] text-[#ad625a]'
          : 'bg-[#edf4eb] text-[#5b7655]'
      }`}
    >
      {isBanned ? 'Banni' : 'Actif'}
    </span>
  )
}

function ClientCount({ label, value }: { label: string; value: number }) {
  return (
    <article className="rounded-2xl border border-[#eee8e2] bg-white p-5">
      <p className="text-sm text-[#8d817a]">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-[#302724]">{value}</p>
    </article>
  )
}

function getDateTime(date: Date | string | number | undefined) {
  if (!date) return 0
  const time = date instanceof Date ? date.getTime() : new Date(date).getTime()
  return Number.isNaN(time) ? 0 : time
}
