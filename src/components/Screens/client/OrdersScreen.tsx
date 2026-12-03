import TitleBar from '#/components/TitleBar'
import { useAllCommande } from '#/hook/admin-query-hook/commande'
import type { commandeType } from '#/schema'
import { formatDate } from '#/utils/FormatDate'
import { useState } from 'react'

function OrdersScreen() {
  const { data = [], isLoading } = useAllCommande()
  const [selectedOrder, setSelectedOrder] = useState<commandeType | null>(null)

  return (
    <main>
      <TitleBar suject="my" complement="orders" bar="right" />
      <div className="w-full bg-[#D1D1D1] h-[1px] mt-[13px]" />

      {isLoading ? (
        <p className="py-10 text-center text-[#8d817a]">
          Chargement de vos commandes...
        </p>
      ) : data.length === 0 ? (
        <p className="py-10 text-center text-[#8d817a]">
          Vous n’avez aucune commande pour le moment.
        </p>
      ) : (
        <div className="space-y-4">
          {data.map((order) => (
            <article
              key={order.id}
              className="border-b border-[#D1D1D1] py-[25px]"
            >
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                <div>
                  <p className="mb-2 text-sm text-[#989898]">
                    Commande {order.id}
                  </p>
                  <p className="md:text-[22px] font-medium">
                    {order.items.map((item) => item.productName).join(', ')}
                  </p>
                  <p className="mt-3 md:text-[24px] font-light">
                    {order.amount.toLocaleString('fr-FR')} FCFA
                  </p>
                  <p className="mt-2 text-[#989898]">
                    Commandée le :{' '}
                    {order.created_at
                      ? formatDate(order.created_at)
                      : formatDate(undefined)}
                  </p>
                </div>

                <div className="md:text-right">
                  <p
                    className={`inline-flex rounded-full px-3 py-1 text-sm ${
                      order.status === 'Livrée'
                        ? 'bg-[#edf4eb] text-[#5b7655]'
                        : order.status === 'Annulée'
                          ? 'bg-[#fbefed] text-[#ad625a]'
                          : 'bg-[#edf1f8] text-[#637998]'
                    }`}
                  >
                    {order.status}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedOrder(
                        selectedOrder?.id === order.id ? null : order,
                      )
                    }
                    className="mt-3 block h-[50px] w-full border border-[#BABABA] rounded-md md:w-[178px]"
                  >
                    {selectedOrder?.id === order.id
                      ? 'Masquer les détails'
                      : 'Voir les détails'}
                  </button>
                </div>
              </div>

              {selectedOrder?.id === order.id && (
                <div className="mt-5 grid gap-4 rounded-xl bg-[#faf8f6] p-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-[#8d817a]">Livraison</p>
                    <p className="mt-1 font-medium">{order.customer}</p>
                    <p className="mt-1 text-sm text-[#71655e]">{order.phone}</p>
                    <p className="mt-2 text-sm text-[#71655e]">
                      {order.address}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#8d817a]">Paiement</p>
                    <p className="mt-1 text-sm text-[#71655e]">
                      {order.paymentMethod || 'À la livraison'}
                    </p>
                    <p className="mt-3 text-xs text-[#8d817a]">Articles</p>
                    <div className="mt-1 space-y-1">
                      {order.items.map((item) => (
                        <p
                          key={item.productId}
                          className="text-sm text-[#71655e]"
                        >
                          {item.productName} — Quantité : {item.quantity}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  )
}

export default OrdersScreen
