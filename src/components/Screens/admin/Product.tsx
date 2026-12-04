import DeleteDialog from '#/components/DeleteDialog'
import ProductImage from '#/components/ProductImage'
import { useAllCat } from '#/hook/admin-query-hook/categorie'
import { useAllCommande } from '#/hook/admin-query-hook/commande'
import {
  useAllAdminProd,
  useDeleteProd,
  useUpdateProd,
} from '#/hook/admin-query-hook/product'
import type { AdminPage } from '#/hook/current-page-admin'
import type { productType } from '#/schema'
import {
  Archive,
  ArchiveRestore,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { formatPrice } from './adminData'
import { AdminPageHeader } from './AdminShared'
import { ProductDetails, ProductEditor } from './ProductModals'

export default function Product({
  setPageLayout,
}: {
  setPageLayout: (value: AdminPage) => void
}) {
  const [fieldValue, setFieldValue] = useState({
    searchInput: '',
    searchCategory: '',
  })
  const [listView, setListView] = useState<'active' | 'archive'>('active')

  const [productItems, setProductItems] = useState<productType | null>(null)
  const [productToDelete, setProductToDelete] = useState<productType | null>(
    null,
  )
  const [isOpenDetail, setIsOpenDetail] = useState<boolean>(false)
  const [isOpenEdit, setIsOpentEdit] = useState<boolean>(false)

  const allProductQuery = useAllAdminProd()
  const dataProductQuery = allProductQuery.data ?? []
  const activeProducts = dataProductQuery.filter(
    (product) => !product.archived,
  )
  const archivedProducts = dataProductQuery.filter(
    (product) => product.archived === true,
  )
  const productsForView =
    listView === 'archive' ? archivedProducts : activeProducts
  const updateProductMutation = useUpdateProd()
  const deleteProductMutation = useDeleteProd()
  const allCategorieQuery = useAllCat()
  const dataCategorieQuery = allCategorieQuery.data ?? []
  const allOrdersQuery = useAllCommande()
  const soldByProduct = useMemo(() => {
    const sold = new Map<string, number>()
    for (const order of allOrdersQuery.data ?? []) {
      if (order.status === 'Annulée') continue
      for (const item of order.items) {
        sold.set(
          item.productId,
          (sold.get(item.productId) ?? 0) + item.quantity,
        )
      }
    }
    return sold
  }, [allOrdersQuery.data])
  const productFilter = useMemo(() => {
    const searchTerm = fieldValue.searchInput.trim().toLocaleLowerCase()
    return productsForView
      .filter((product) => {
        const categoryName =
          dataCategorieQuery.find((category) => category.id === product.category)
            ?.name ?? ''
        const searchableText =
          `${product.name} ${product.sku ?? ''} ${categoryName}`.toLocaleLowerCase()
        const matchesSearch =
          !searchTerm || searchableText.includes(searchTerm)
        const matchesCategory =
          !fieldValue.searchCategory ||
          product.category === fieldValue.searchCategory
        return matchesSearch && matchesCategory
      })
      .map((product) => ({
        ...product,
        sold: product.id ? (soldByProduct.get(product.id) ?? 0) : 0,
      }))
  }, [dataCategorieQuery, fieldValue, productsForView, soldByProduct])

  const productsByCategory = useMemo(() => {
    const counts = new Map<string, number>()
    for (const product of productsForView) {
      counts.set(
        product.category,
        (counts.get(product.category) ?? 0) + 1,
      )
    }
    return counts
  }, [productsForView])

  const hasActiveFilters =
    fieldValue.searchInput.trim() !== '' || fieldValue.searchCategory !== ''

  const onOpenDetail = (productItem: productType) => {
    setIsOpenDetail(true)
    setProductItems(productItem)
  }
  const onOpenEdit = (productItem: productType) => {
    setIsOpentEdit(true)
    setProductItems(productItem)
  }

  const onsubmitUpdateProduct = async (data: Partial<productType>) => {
    try {
      await updateProductMutation.mutateAsync(data)
      toast.success('Produit modifié avec succès')
      setIsOpentEdit(false)
      setProductItems(null)
      return true
    } catch (error) {
      toast.error('Impossible de modifier le produit.', {
        description:
          error instanceof Error ? error.message : 'Erreur inconnue.',
      })
      return false
    }
  }
  const onsubmitDeleteProduct = (id: string) => {
    deleteProductMutation.mutate(id, {
      onSuccess: () => {
        toast.success('Produit supprimé définitivement.')
        setProductToDelete(null)
      },
      onError: (error) => {
        toast.error('Une erreur est survenue', { description: error.message })
      },
    })
  }
  const onArchiveProduct = async (product: productType) => {
    if (!product.id) return
    try {
      await updateProductMutation.mutateAsync({
        id: product.id,
        archived: true,
      })
      toast.success('Produit archivé.')
    } catch (error) {
      toast.error('Impossible d’archiver le produit.', {
        description:
          error instanceof Error ? error.message : 'Erreur inconnue.',
      })
    }
  }
  const onRestoreProduct = async (product: productType) => {
    if (!product.id) return
    try {
      await updateProductMutation.mutateAsync({
        id: product.id,
        archived: false,
      })
      toast.success('Produit réactivé.')
    } catch (error) {
      toast.error('Impossible de réactiver le produit.', {
        description:
          error instanceof Error ? error.message : 'Erreur inconnue.',
      })
    }
  }
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="CATALOGUE"
        title="Vos produits"
        description="Gérez les soins et cosmétiques proposés dans votre boutique."
        action={
          <button
            onClick={() => setPageLayout('new-product')}
            type="button"
            className="inline-flex items-center gap-2 rounded-xl bg-[#302724] px-4 py-3 text-sm font-medium text-white"
          >
            <Plus size={17} />
            Ajouter un produit
          </button>
        }
      />
      <div
        role="tablist"
        aria-label="Afficher les produits actifs ou archivés"
        className="flex w-fit gap-2 rounded-xl bg-[#f7f0eb] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={listView === 'active'}
          onClick={() => setListView('active')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
            listView === 'active'
              ? 'bg-white text-[#302724] shadow-sm'
              : 'text-[#71655e]'
          }`}
        >
          Actifs ({activeProducts.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={listView === 'archive'}
          onClick={() => setListView('archive')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
            listView === 'archive'
              ? 'bg-white text-[#302724] shadow-sm'
              : 'text-[#71655e]'
          }`}
        >
          Archives ({archivedProducts.length})
        </button>
      </div>
      <p className="text-sm text-[#8d817a]">
        L’archivage et la suppression définitive sont disponibles uniquement
        lorsque le stock est à zéro.
      </p>
      <section className="overflow-hidden rounded-2xl border border-[#eee8e2] bg-white">
        <div className="space-y-4 border-b border-[#f3efeb] p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-md">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a99c94]"
              />
              <input
                value={fieldValue.searchInput}
                onChange={(event) =>
                  setFieldValue((current) => ({
                    ...current,
                    searchInput: event.target.value,
                  }))
                }
                aria-label="Rechercher un produit"
                placeholder="Nom, référence ou catégorie..."
                className="w-full rounded-xl border border-[#eee8e2] py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-[#c6a18f]"
              />
              {fieldValue.searchInput && (
                <button
                  type="button"
                  onClick={() =>
                    setFieldValue((current) => ({
                      ...current,
                      searchInput: '',
                    }))
                  }
                  aria-label="Effacer la recherche"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#8d817a] hover:bg-[#f7f0eb]"
                >
                  <X size={15} />
                </button>
              )}
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() =>
                  setFieldValue({ searchInput: '', searchCategory: '' })
                }
                className="inline-flex items-center gap-1 self-start rounded-lg px-3 py-2 text-sm font-medium text-[#a87968] transition hover:bg-[#f7f0eb] sm:self-auto"
              >
                <X size={15} />
                Effacer les filtres
              </button>
            )}
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wide text-[#8d817a]">
              Filtrer par catégorie
            </p>
            <div
              role="group"
              aria-label="Filtrer les produits par catégorie"
              className="flex gap-2 overflow-x-auto pb-1"
            >
              <button
                type="button"
                aria-pressed={!fieldValue.searchCategory}
                onClick={() =>
                  setFieldValue((current) => ({
                    ...current,
                    searchCategory: '',
                  }))
                }
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  !fieldValue.searchCategory
                    ? 'border-[#302724] bg-[#302724] text-white'
                    : 'border-[#eee8e2] bg-white text-[#71655e] hover:border-[#c6a18f]'
                }`}
              >
                Toutes
                <span className="ml-1.5 opacity-70">
                  {dataProductQuery.length}
                </span>
              </button>
              {dataCategorieQuery.map((category) => {
                if (!category.id) return null
                const isSelected = fieldValue.searchCategory === category.id
                return (
                  <button
                    key={category.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      setFieldValue((current) => ({
                        ...current,
                        searchCategory: isSelected ? '' : category.id ?? '',
                      }))
                    }
                    className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      isSelected
                        ? 'border-[#302724] bg-[#302724] text-white'
                        : 'border-[#eee8e2] bg-white text-[#71655e] hover:border-[#c6a18f]'
                    }`}
                  >
                    {category.name}
                    <span className="ml-1.5 opacity-70">
                      {productsByCategory.get(category.id) ?? 0}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
          <p aria-live="polite" className="text-xs text-[#8d817a]">
            {productFilter.length} produit
            {productFilter.length > 1 ? 's' : ''} affiché
            {productFilter.length > 1 ? 's' : ''}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-[#faf8f6] text-xs uppercase tracking-wide text-[#8d817a]">
              <tr>
                <th className="px-5 py-3 font-medium">Produit</th>
                <th className="px-5 py-3 font-medium">Référence</th>
                <th className="px-5 py-3 font-medium">Catégorie</th>
                <th className="px-5 py-3 font-medium">Prix</th>
                <th className="px-5 py-3 font-medium">Stock</th>
                <th className="px-5 py-3 font-medium">Vendus</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f3efeb]">
              {productFilter.map((prod) => (
                <ProductRow
                  key={prod.id}
                  product={prod}
                  categories={dataCategorieQuery}
                  onOpenDetail={onOpenDetail}
                  onOpenEdit={onOpenEdit}
                  onArchive={() => void onArchiveProduct(prod)}
                  onRestore={() => void onRestoreProduct(prod)}
                  onDelete={() => setProductToDelete(prod)}
                />
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-[#f3efeb] px-5 py-3 text-xs text-[#8d817a]">
          {productFilter.length} produit{productFilter.length > 1 ? 's' : ''}{' '}
          affiché{productFilter.length > 1 ? 's' : ''}
        </p>
      </section>
      {allProductQuery.isPending && (
        <p className="text-sm text-[#8d817a]">Chargement des produits…</p>
      )}
      {allProductQuery.isError && (
        <p role="alert" className="text-sm text-red-700">
          Impossible de charger les produits. Veuillez réessayer.
        </p>
      )}
      {allOrdersQuery.isError && (
        <p role="alert" className="text-sm text-red-700">
          Les quantités vendues n’ont pas pu être chargées.
        </p>
      )}
      {!allProductQuery.isPending && productFilter.length === 0 && (
        <p className="text-sm text-[#8d817a]">
          {productFilter.length === 0 && hasActiveFilters
            ? 'Aucun produit ne correspond à ces filtres.'
            : listView === 'archive'
              ? 'Aucun produit dans les archives.'
              : 'Aucun produit dans le catalogue.'}
        </p>
      )}
      {isOpenDetail && productItems && (
        <ProductDetails
          productItems={productItems}
          setIsOpenDetail={setIsOpenDetail}
          setIsOpentEdit={setIsOpentEdit}
        />
      )}
      {isOpenEdit && productItems && (
        <ProductEditor
          productItems={productItems}
          setIsOpentEdit={setIsOpentEdit}
          onUpdateProduct={onsubmitUpdateProduct}
          isloading={updateProductMutation.isPending}
        />
      )}
      {productToDelete && (
        <DeleteDialog
          isOpen
          title="Supprimer définitivement le produit"
          description={`Supprimer définitivement « ${productToDelete.name} » ?`}
          warningMessage="Cette suppression est irréversible. Le produit doit être archivé et son stock doit être à zéro."
          onConfirm={() => {
            if (productToDelete.id) onsubmitDeleteProduct(productToDelete.id)
          }}
          onCancel={() => setProductToDelete(null)}
          loading={deleteProductMutation.isPending}
        />
      )}
    </div>
  )
}

function ProductRow({
  product,
  categories,
  onOpenEdit,
  onOpenDetail,
  onArchive,
  onRestore,
  onDelete,
}: {
  product: productType
  categories: { id?: string; name: string }[]
  onOpenEdit: (value: productType) => void
  onOpenDetail: (value: productType) => void
  onArchive: () => void
  onRestore: () => void
  onDelete: () => void
}) {
  const canArchiveOrDelete = product.stock === 0

  return (
    <tr>
      <td className="px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#f7f0eb] text-lg">
            <ProductImage
              src={product.images?.[0]}
              alt={product.name}
              width={160}
              className="size-11 rounded-xl object-contain p-1"
            />
          </div>
          <span className="font-medium text-[#302724]">{product.name}</span>
        </div>
      </td>
      <td className="px-5 py-4 text-[#8d817a]">{product.sku}</td>
      <td className="px-5 py-4 text-[#625650]">
        {categories.find((cat) => cat.id === product.category)?.name ??
          'Sans catégorie'}
      </td>
      <td className="px-5 py-4 font-medium text-[#302724]">
        {formatPrice(product.price)}
      </td>
      <td className="px-5 py-4 text-[#625650]">{product.stock}</td>
      <td className="px-5 py-4 text-[#625650]">{product.sold}</td>
      <td className="px-5 py-4">
        <div className="flex items-center gap-1">
          <button
            onClick={() => onOpenDetail(product)}
            type="button"
            aria-label={`Voir ${product.name}`}
            className="rounded-lg p-2 text-[#71655e] hover:bg-[#faf8f6]"
          >
            <Eye size={16} />
          </button>
          <button
            onClick={() => onOpenEdit(product)}
            type="button"
            aria-label={`Modifier ${product.name}`}
            className="rounded-lg p-2 text-[#71655e] hover:bg-[#f7f0eb]"
          >
            <Pencil size={16} />
          </button>
          {product.archived ? (
            <>
              <button
                onClick={onRestore}
                type="button"
                aria-label={`Réactiver ${product.name}`}
                title="Réactiver ce produit"
                className="rounded-lg p-2 text-[#71655e] hover:bg-[#f7f0eb]"
              >
                <ArchiveRestore size={16} />
              </button>
              <button
                onClick={onDelete}
                type="button"
                disabled={!canArchiveOrDelete}
                aria-label={`Supprimer définitivement ${product.name}`}
                title={
                  canArchiveOrDelete
                    ? 'Supprimer définitivement'
                    : 'Le stock doit être à zéro pour supprimer'
                }
                className="rounded-lg p-2 text-[#a99c94] hover:bg-[#fbefed] hover:text-[#b05d54] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 size={16} />
              </button>
            </>
          ) : (
            <button
              onClick={onArchive}
              type="button"
              disabled={!canArchiveOrDelete}
              aria-label={`Archiver ${product.name}`}
              title={
                canArchiveOrDelete
                  ? 'Archiver ce produit'
                  : 'Le stock doit être à zéro pour archiver'
              }
              className="rounded-lg p-2 text-[#71655e] hover:bg-[#f7f0eb] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Archive size={16} />
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}
