import FormField from '#/components/FormField'
import Loader from '#/components/Loader'
import { useAllProd } from '#/hook/admin-query-hook/product'
import { useAddStock, useAllStock } from '#/hook/admin-query-hook/stock'
import { stockMouvementSchema } from '#/schema'
import type { productType, stockMouvementType } from '#/schema'
import { formatDate } from '#/utils/FormatDate'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Eye,
  Package,
  Search,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { AdminPageHeader, EmptyState } from './AdminShared'

export default function Inventory() {
  const [search, setSearch] = useState('')
  const [productSearch, setProductSearch] = useState('')
  const [productForDetailsId, setProductForDetailsId] = useState<string | null>(
    null,
  )
  const addStockMutation = useAddStock()
  const productsQuery = useAllProd()
  const stockQuery = useAllStock()
  const products = productsQuery.data ?? []
  const movements = stockQuery.data ?? []
  const productForDetails = products.find(
    (product) => product.id === productForDetailsId,
  )

  const stockForm = useForm<stockMouvementType>({
    resolver: zodResolver(stockMouvementSchema),
    defaultValues: {
      productId: '',
      productName: '',
      type: 'Ajout',
      quantity: 1,
      description: '',
    },
  })
  const errors = stockForm.formState.errors
  const movementType = stockForm.watch('type')
  const productId = stockForm.watch('productId')
  const { setValue } = stockForm
  const selectedProduct = products.find((product) => product.id === productId)

  useEffect(() => {
    setValue('productName', selectedProduct?.name ?? '')
    setValue('sku', selectedProduct?.sku ?? '')
  }, [selectedProduct, setValue])

  const filteredProducts = useMemo(() => {
    const term = productSearch.trim().toLocaleLowerCase()
    return products.filter(
      (product) =>
        !term ||
        [product.name, product.sku, product.category]
          .filter(Boolean)
          .some((value) => value?.toLocaleLowerCase().includes(term)),
    )
  }, [products, productSearch])

  const filteredMovements = useMemo(() => {
    const term = search.trim().toLocaleLowerCase()
    return [...movements]
      .filter(
        (movement) =>
          !term ||
          [
            movement.productName,
            movement.sku,
            movement.type,
            movement.description,
          ]
            .filter(Boolean)
            .some((value) => value?.toLocaleLowerCase().includes(term)),
      )
      .sort((first, second) => getMovementTime(second) - getMovementTime(first))
  }, [movements, search])

  const totalUnits = products.reduce(
    (sum, product) => sum + (product.stock ?? 0),
    0,
  )
  const lowStockCount = products.filter(
    (product) =>
      (product.stock ?? 0) <= (product.lowStockThreshold ?? 5),
  ).length

  const submitMovement = async (data: stockMouvementType) => {
    try {
      await addStockMutation.mutateAsync(data)
      toast.success(
        data.type === 'Ajout'
          ? 'Entrée de stock enregistrée.'
          : 'Retrait de stock enregistré.',
      )
      stockForm.reset({
        productId: '',
        productName: '',
        sku: undefined,
        type: movementType,
        quantity: 1,
        description: '',
      })
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Impossible d’enregistrer le mouvement.',
      )
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="GESTION DES INVENTAIRES"
        title="Mouvements de stock"
        description="Consultez les quantités disponibles et enregistrez les entrées ou sorties."
      />
      {(productsQuery.isError || stockQuery.isError) && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          Les données d’inventaire n’ont pas pu être chargées.
        </p>
      )}
      <section className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Références produits"
          value={productsQuery.isPending ? '…' : String(products.length)}
        />
        <SummaryCard
          label="Unités en stock"
          value={productsQuery.isPending ? '…' : String(totalUnits)}
        />
        <SummaryCard
          label="Sous le seuil d’alerte"
          value={productsQuery.isPending ? '…' : String(lowStockCount)}
          alert={lowStockCount > 0}
        />
      </section>
      <section className="overflow-hidden rounded-2xl border border-[#eee8e2] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#f3efeb] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-[#302724]">
              Stock actuel par produit
            </h2>
            <p className="mt-1 text-xs text-[#8d817a]">
              Consultez les quantités disponibles et les seuils d’alerte.
            </p>
          </div>
          <label className="relative w-full sm:max-w-56">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a99c94]"
            />
            <input
              value={productSearch}
              onChange={(event) => setProductSearch(event.target.value)}
              aria-label="Rechercher un produit en stock"
              placeholder="Nom ou référence..."
              className="w-full rounded-xl border border-[#eee8e2] py-2.5 pl-9 pr-3 text-sm"
            />
          </label>
        </div>
        {productsQuery.isPending ? (
          <p className="p-5 text-sm text-[#8d817a]">
            Chargement des produits…
          </p>
        ) : filteredProducts.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-160 text-left text-sm">
              <thead className="bg-[#faf8f6] text-xs uppercase tracking-wide text-[#8d817a]">
                <tr>
                  <th className="px-5 py-3 font-medium">Produit</th>
                  <th className="px-5 py-3 font-medium">Stock actuel</th>
                  <th className="px-5 py-3 font-medium">Seuil d’alerte</th>
                  <th className="px-5 py-3 font-medium">État</th>
                  <th className="px-5 py-3 font-medium">Détails</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f3efeb]">
                {filteredProducts.map((product) => {
                  const quantity = product.stock ?? 0
                  const threshold = product.lowStockThreshold ?? 5
                  const isLowStock = quantity <= threshold

                  return (
                    <tr key={product.id}>
                      <td className="px-5 py-4">
                        <p className="font-medium text-[#302724]">
                          {product.name}
                        </p>
                        <p className="mt-1 text-xs text-[#8d817a]">
                          {product.sku || 'Sans référence'}
                        </p>
                      </td>
                      <td className="px-5 py-4 font-semibold text-[#302724]">
                        {quantity} unité{quantity === 1 ? '' : 's'}
                      </td>
                      <td className="px-5 py-4 text-[#625650]">
                        {threshold} unités
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            isLowStock
                              ? 'bg-[#fbefed] text-[#ad625a]'
                              : 'bg-[#edf4eb] text-[#5b7655]'
                          }`}
                        >
                          {isLowStock ? 'Stock faible' : 'Disponible'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          aria-label={`Voir le stock de ${product.name}`}
                          aria-pressed={productForDetailsId === product.id}
                          onClick={() =>
                            setProductForDetailsId((currentId) =>
                              currentId === product.id ? null : product.id ?? null,
                            )
                          }
                          className="rounded-lg border border-[#eee8e2] p-2 text-[#71655e] hover:bg-[#faf8f6]"
                        >
                          <Eye size={16} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-5">
            <EmptyState>
              {products.length
                ? 'Aucun produit ne correspond à cette recherche.'
                : 'Aucun produit dans le catalogue.'}
            </EmptyState>
          </div>
        )}
        {productForDetails && (
          <StockProductDetails
            product={productForDetails}
            movements={movements}
            onClose={() => setProductForDetailsId(null)}
          />
        )}
      </section>
      <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="overflow-hidden rounded-2xl border border-[#eee8e2] bg-white">
          <div className="flex flex-col gap-3 border-b border-[#f3efeb] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-[#302724]">
                Historique des mouvements
              </h2>
              <p className="mt-1 text-xs text-[#8d817a]">
                {stockQuery.isPending
                  ? 'Chargement…'
                  : `${filteredMovements.length} mouvement(s)`}
              </p>
            </div>
            <label className="relative w-full sm:max-w-56">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a99c94]"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Rechercher un mouvement"
                placeholder="Produit, type, motif..."
                className="w-full rounded-xl border border-[#eee8e2] py-2.5 pl-9 pr-3 text-sm"
              />
            </label>
          </div>
          {stockQuery.isPending ? (
            <p className="p-5 text-sm text-[#8d817a]">
              Chargement des mouvements…
            </p>
          ) : filteredMovements.length ? (
            filteredMovements.map((movement) => (
              <MovementRow
                key={movement.id}
                stockItem={movement}
              />
            ))
          ) : (
            <div className="p-5">
              <EmptyState>
                Aucun mouvement ne correspond à cette recherche.
              </EmptyState>
            </div>
          )}
        </div>
        <form
          onSubmit={stockForm.handleSubmit(submitMovement)}
          className="space-y-4 rounded-2xl border border-[#eee8e2] bg-white p-5 sm:p-6"
        >
          <div>
            <h2 className="font-semibold text-[#302724]">
              Enregistrer un mouvement
            </h2>
            <p className="mt-1 text-sm text-[#8d817a]">
              L’historique est conservé. Pour corriger une erreur, ajoutez un
              mouvement inverse avec son justificatif.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#f7f5f2] p-1">
            {(['Ajout', 'Retrait'] as const).map((type) => (
              <button
                key={type}
                onClick={() => stockForm.setValue('type', type)}
                type="button"
                className={`rounded-lg px-3 py-2.5 text-sm font-medium text-[#302724] ${
                  movementType === type ? 'bg-white shadow-sm' : ''
                }`}
              >
                {type === 'Ajout' ? 'Ajouter' : 'Retirer'}
              </button>
            ))}
          </div>
          <FormField label="Produit" error={errors.productId?.message}>
            <select
              {...stockForm.register('productId')}
              className="w-full rounded-xl border border-[#eee8e2] bg-white px-3 py-3 text-sm"
            >
              <option value="">Sélectionnez un produit</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} · {product.stock ?? 0} en stock
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            label={movementType === 'Ajout' ? 'Quantité à ajouter' : 'Quantité à retirer'}
            error={errors.quantity?.message}
          >
            <input
              {...stockForm.register('quantity', { valueAsNumber: true })}
              min="1"
              step="1"
              type="number"
              placeholder="Ex. 10"
              className="w-full rounded-xl border border-[#eee8e2] px-3 py-3 text-sm"
            />
          </FormField>
          <FormField
            label={movementType === 'Ajout' ? 'Description' : 'Justificatif'}
            error={errors.description?.message}
          >
            <textarea
              {...stockForm.register('description')}
              required={movementType === 'Retrait'}
              rows={3}
              placeholder={
                movementType === 'Ajout'
                  ? 'Ex. Réception fournisseur'
                  : 'Ex. Produit endommagé ou sortie liée à une commande'
              }
              className="w-full resize-y rounded-xl border border-[#eee8e2] px-3 py-3 text-sm"
            />
          </FormField>
          <button
            disabled={
              addStockMutation.isPending ||
              productsQuery.isPending ||
              products.length === 0
            }
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#302724] px-4 py-3 text-sm font-medium text-white disabled:opacity-60"
          >
            <Loader
              isloading={addStockMutation.isPending}
              title={
                <>
                  <Package size={17} />
                  Enregistrer le mouvement
                </>
              }
            />
          </button>
        </form>
      </section>
    </div>
  )
}

function StockProductDetails({
  product,
  movements,
  onClose,
}: {
  product: productType
  movements: stockMouvementType[]
  onClose: () => void
}) {
  const productMovements = movements
    .filter((movement) => movement.productId === product.id)
    .sort((first, second) => getMovementTime(second) - getMovementTime(first))

  return (
    <div className="border-t border-[#f3efeb] bg-[#faf8f6] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#a87968]">
            Fiche de stock
          </p>
          <h3 className="mt-1 text-lg font-semibold text-[#302724]">
            {product.name}
          </h3>
          <p className="mt-1 text-sm text-[#8d817a]">
            {product.sku || 'Sans référence'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer les détails du stock"
          className="rounded-lg border border-[#eee8e2] bg-white p-2 text-[#71655e]"
        >
          <X size={16} />
        </button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <SummaryCard
          label="Stock disponible"
          value={`${product.stock ?? 0} unités`}
        />
        <SummaryCard
          label="Seuil d’alerte"
          value={`${product.lowStockThreshold ?? 5} unités`}
        />
        <SummaryCard
          label="Prix unitaire"
          value={`${(product.price ?? 0).toLocaleString('fr-FR')} FCFA`}
        />
      </div>
      <div className="mt-5">
        <h4 className="font-medium text-[#302724]">
          Historique des mouvements ({productMovements.length})
        </h4>
        {productMovements.length ? (
          <div className="mt-2 divide-y divide-[#eee8e2] rounded-xl border border-[#eee8e2] bg-white">
            {productMovements.map((movement) => {
              const isAddition = movement.type === 'Ajout'
              return (
                <div
                  key={movement.id}
                  className="flex flex-col gap-1 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-[#302724]">
                      {movement.type} · {formatDate(movement.created_at)}
                    </p>
                    {movement.description && (
                      <p className="mt-1 text-xs text-[#8d817a]">
                        {movement.description}
                      </p>
                    )}
                  </div>
                  <span
                    className={`text-sm font-semibold ${
                      isAddition ? 'text-[#5b7655]' : 'text-[#ad625a]'
                    }`}
                  >
                    {isAddition ? '+' : '-'}
                    {movement.quantity}
                  </span>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="mt-2 rounded-xl border border-[#eee8e2] bg-white p-4 text-sm text-[#8d817a]">
            Aucun mouvement enregistré pour ce produit.
          </p>
        )}
      </div>
    </div>
  )
}

function getMovementTime(movement: stockMouvementType) {
  const createdAt = movement.created_at
  if (!createdAt) return 0
  const time =
    createdAt instanceof Date
      ? createdAt.getTime()
      : new Date(String(createdAt)).getTime()
  return Number.isNaN(time) ? 0 : time
}

function SummaryCard({
  label,
  value,
  alert = false,
}: {
  label: string
  value: string
  alert?: boolean
}) {
  return (
    <article className="rounded-2xl border border-[#eee8e2] bg-white p-5">
      <p className="text-sm text-[#8d817a]">{label}</p>
      <p
        className={`mt-2 text-2xl font-semibold ${
          alert ? 'text-[#b05d54]' : 'text-[#302724]'
        }`}
      >
        {value}
      </p>
    </article>
  )
}

function MovementRow({
  stockItem,
}: {
  stockItem: stockMouvementType
}) {
  const isAddition = stockItem.type === 'Ajout'
  const MovementIcon = isAddition ? ArrowDownToLine : ArrowUpFromLine
  return (
    <article className="flex items-center justify-between gap-3 border-b border-[#f3efeb] p-4 last:border-0 sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${
            isAddition
              ? 'bg-[#edf4eb] text-[#5b7655]'
              : 'bg-[#fbefed] text-[#ad625a]'
          }`}
        >
          <MovementIcon size={17} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-[#302724]">
            {stockItem.productName}
          </p>
          <p className="mt-1 truncate text-xs text-[#8d817a]">
            {stockItem.sku ?? 'Sans référence'} · {stockItem.type} ·{' '}
            {formatDate(stockItem.created_at)}
          </p>
          {stockItem.description && (
            <p className="mt-1 truncate text-xs text-[#a99c94]">
              {stockItem.description}
            </p>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span
          className={`whitespace-nowrap text-sm font-semibold ${
            isAddition ? 'text-[#5b7655]' : 'text-[#ad625a]'
          }`}
        >
          {isAddition ? '+' : '-'}
          {stockItem.quantity}
        </span>
      </div>
    </article>
  )
}
