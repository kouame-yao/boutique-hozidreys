import CardProduct from '#/components/CardProduct'
import DropdownIcon from '#/components/icons/DropdownIcon'
import TitleBar from '#/components/TitleBar'
import type { categoryType, productType } from '#/schema'
import { Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'

interface CollectionFilter {
  categoryId: string
  search: string
  trie: 'croissant' | 'decroissant' | 'Tout'
}

function CollectionScreen({
  product,
  category,
}: {
  product: productType[]
  category: categoryType[]
}) {
  const [filter, setFilter] = useState<CollectionFilter>({
    categoryId: '',
    search: '',
    trie: 'Tout',
  })

  const filteredProducts = useMemo(() => {
    const searchTerm = filter.search.trim().toLocaleLowerCase()
    const filtered = product.filter((item) => {
      const categoryName =
        category.find((entry) => entry.id === item.category)?.name ?? ''
      const searchableText =
        `${item.name} ${item.sku ?? ''} ${item.description ?? ''} ${categoryName}`.toLocaleLowerCase()
      return (
        (!filter.categoryId || item.category === filter.categoryId) &&
        (!searchTerm || searchableText.includes(searchTerm))
      )
    })
    const result = [...filtered]

    if (filter.trie !== 'Tout') {
      result.sort((first, second) =>
        filter.trie === 'croissant'
          ? Number(first.price) - Number(second.price)
          : Number(second.price) - Number(first.price),
      )
    }
    return result
  }, [filter, product, category])

  return (
    <main className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 pb-16 sm:gap-8 md:grid-cols-[240px_minmax(0,1fr)] lg:gap-10">
      <aside className="w-full md:sticky md:top-6">
        <CategoryFilter
          categories={category}
          selectedCategoryId={filter.categoryId}
          setFilter={setFilter}
        />
      </aside>
      <AllCollections
        product={filteredProducts}
        categories={category}
        filter={filter}
        setFilter={setFilter}
      />
    </main>
  )
}

export default CollectionScreen

const AllCollections = ({
  product,
  categories,
  filter,
  setFilter,
}: {
  product: productType[]
  categories: categoryType[]
  filter: CollectionFilter
  setFilter: Dispatch<SetStateAction<CollectionFilter>>
}) => {
  const hasActiveFilters = Boolean(filter.search.trim() || filter.categoryId)

  return (
    <section className="min-w-0">
      <div className="mb-5 flex flex-col gap-4 border-b border-[#e8ddd3] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <TitleBar suject="Nos" complement="produits" bar="right" />
        </div>
        <label className="relative flex w-full items-center rounded-lg border border-[#e8ddd3] bg-white px-3 sm:w-auto sm:min-w-56">
          <span className="sr-only">Trier les produits</span>
          <select
            value={filter.trie}
            onChange={(event) =>
              setFilter((previous) => ({
                ...previous,
                trie: event.target.value as CollectionFilter['trie'],
              }))
            }
            className="w-full appearance-none bg-transparent py-3 pr-7 text-sm text-[#625650] outline-none"
          >
            <option value="Tout">Trier : pertinence</option>
            <option value="croissant">Prix croissant</option>
            <option value="decroissant">Prix décroissant</option>
          </select>
          <span className="pointer-events-none absolute right-3 text-[#8d817a]">
            <DropdownIcon />
          </span>
        </label>
      </div>
      <div className="relative sticky top-4 z-20 mb-3 md:top-6">
        <Search
          size={17}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a99c94]"
        />
        <input
          id="collection-search"
          value={filter.search}
          onChange={(event) =>
            setFilter((previous) => ({
              ...previous,
              search: event.target.value,
            }))
          }
          aria-label="Rechercher dans la collection"
          placeholder="Rechercher un produit ou une référence..."
          className="w-full rounded-lg border border-[#e8ddd3] bg-white py-3 pl-10 pr-10 text-sm outline-none transition focus:border-[#a87968]"
        />
        {filter.search && (
          <button
            type="button"
            onClick={() =>
              setFilter((previous) => ({ ...previous, search: '' }))
            }
            aria-label="Effacer la recherche"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#8d817a] hover:bg-[#f7f0eb]"
          >
            <X size={15} />
          </button>
        )}
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p aria-live="polite" className="text-sm text-[#8d817a]">
          {product.length} produit{product.length === 1 ? '' : 's'}
          {filter.categoryId
            ? ` dans ${categories.find((item) => item.id === filter.categoryId)?.name ?? 'cette catégorie'}`
            : ''}
        </p>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={() =>
              setFilter((previous) => ({
                ...previous,
                categoryId: '',
                search: '',
              }))
            }
            className="inline-flex items-center gap-1 text-xs font-medium text-[#a87968] hover:text-[#302724]"
          >
            <X size={14} />
            Effacer les filtres
          </button>
        )}
      </div>
      {product.length ? (
        <CardProduct
          view="col-4"
          data={product}
          mobileTwoColumns
        />
      ) : (
        <p className="rounded-xl border border-[#e8ddd3] bg-[#faf8f6] p-6 text-center text-sm text-[#8d817a]">
          Aucun produit ne correspond à ces filtres.
        </p>
      )}
    </section>
  )
}

const CategoryFilter = ({
  categories,
  selectedCategoryId,
  setFilter,
}: {
  categories: categoryType[]
  selectedCategoryId: string
  setFilter: Dispatch<SetStateAction<CollectionFilter>>
}) => {
  return (
    <section className="rounded-xl border border-[#e8ddd3] bg-[#faf8f6] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[#302724]">
          Catégories
        </h2>
        {selectedCategoryId && (
          <button
            type="button"
            onClick={() =>
              setFilter((previous) => ({ ...previous, categoryId: '' }))
            }
            className="inline-flex items-center gap-1 text-xs text-[#a87968] underline underline-offset-2"
          >
            <X size={13} />
            Effacer
          </button>
        )}
      </div>
      {categories.length ? (
        <div
          role="group"
          aria-label="Filtrer par catégorie"
          className="mt-4 flex flex-wrap gap-2 md:flex-col"
        >
          <button
            type="button"
            aria-pressed={!selectedCategoryId}
            onClick={() =>
              setFilter((previous) => ({ ...previous, categoryId: '' }))
            }
            className={`rounded-lg px-3 py-2 text-left text-sm transition ${
              !selectedCategoryId
                ? 'bg-[#302724] font-medium text-white'
                : 'bg-white text-[#625650] hover:bg-[#f7f0eb]'
            }`}
          >
            Tous les produits
          </button>
          {categories.map((item) => {
            if (!item.id) return null
            const isSelected = selectedCategoryId === item.id
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() =>
                  setFilter((previous) => ({
                    ...previous,
                    categoryId: isSelected ? '' : item.id ?? '',
                  }))
                }
                className={`rounded-lg px-3 py-2 text-left text-sm transition ${
                  isSelected
                    ? 'bg-[#302724] font-medium text-white'
                    : 'bg-white text-[#625650] hover:bg-[#f7f0eb]'
                }`}
              >
                {item.name}
              </button>
            )
          })}
        </div>
      ) : (
        <p className="mt-3 text-sm text-[#8d817a]">
          Aucune catégorie disponible.
        </p>
      )}
    </section>
  )
}
