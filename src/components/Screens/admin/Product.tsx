import DeleteDialog from '#/components/DeleteDialog'
import ProductImage from '#/components/ProductImage'
import { useAllCat } from '#/hook/admin-query-hook/categorie'
import { useAllCommande } from '#/hook/admin-query-hook/commande'
import {
  useAllProd,
  useDeleteProd,
  useUpdateProd,
} from '#/hook/admin-query-hook/product'
import type { AdminPage } from '#/hook/current-page-admin'
import type { productType } from '#/schema'
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react'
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

  const [productItems, setProductItems] = useState<productType | null>(null)
  const [productToDelete, setProductToDelete] = useState<productType | null>(
    null,
  )
  const [isOpenDetail, setIsOpenDetail] = useState<boolean>(false)
  const [isOpenEdit, setIsOpentEdit] = useState<boolean>(false)

  const allProductQuery = useAllProd()
  const dataProductQuery = allProductQuery.data ?? []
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
  const arraySelect = dataCategorieQuery.map((cat) => {
    return {
      name: cat.name,
      id: cat.id,
    }
  })

  const productFilter = useMemo(() => {
    const searchTerm = fieldValue.searchInput.trim().toLocaleLowerCase()
    return dataProductQuery
      .filter((product) => {
        const matchesName =
          !searchTerm || product.name.toLocaleLowerCase().includes(searchTerm)
        const matchesCategory =
          !fieldValue.searchCategory ||
          product.category === fieldValue.searchCategory
        return matchesName && matchesCategory
      })
      .map((product) => ({
        ...product,
        sold: product.id ? (soldByProduct.get(product.id) ?? 0) : 0,
      }))
  }, [dataProductQuery, fieldValue, soldByProduct])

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
        toast.success('Produit supprimer avec succès')
        setProductToDelete(null)
      },
      onError: (error) => {
        toast.error('Une erreur est survenue', { description: error.message })
      },
    })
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
      <section className="overflow-hidden rounded-2xl border border-[#eee8e2] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#f3efeb] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="relative w-full sm:max-w-sm">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a99c94]"
            />
            <input
              value={fieldValue.searchInput}
              onChange={(e) =>
                setFieldValue({ ...fieldValue, searchInput: e.target.value })
              }
              aria-label="Rechercher un produit"
              placeholder="Rechercher un produit..."
              className="w-full rounded-xl border border-[#eee8e2] py-2.5 pl-10 pr-3 text-sm"
            />
          </div>
          <select
            value={fieldValue.searchCategory}
            onChange={(e) =>
              setFieldValue({
                ...fieldValue,
                searchCategory: e.target.value,
              })
            }
            aria-label="Filtrer par catégorie"
            className="rounded-xl border border-[#eee8e2] bg-white px-3 py-2.5 text-sm text-[#625650]"
          >
            <option value={''}>Toutes les catégories</option>
            {arraySelect.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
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
          Impossible de charger les produits : {allProductQuery.error.message}
        </p>
      )}
      {allOrdersQuery.isError && (
        <p role="alert" className="text-sm text-red-700">
          Les quantités vendues n’ont pas pu être chargées.
        </p>
      )}
      {!allProductQuery.isPending && productFilter.length === 0 && (
        <p className="text-sm text-[#8d817a]">
          {dataProductQuery.length
            ? 'Aucun produit ne correspond à ces filtres.'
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
          title="Supprimer le produit"
          description={`Supprimer « ${productToDelete.name} » du catalogue ?`}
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
  onDelete,
}: {
  product: productType
  categories: { id?: string; name: string }[]
  onOpenEdit: (value: productType) => void
  onOpenDetail: (value: productType) => void
  onDelete: () => void
}) {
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
          <button
            onClick={onDelete}
            type="button"
            aria-label={`Supprimer ${product.name}`}
            className="rounded-lg p-2 text-[#a99c94] hover:bg-[#fbefed] hover:text-[#b05d54]"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </td>
    </tr>
  )
}
