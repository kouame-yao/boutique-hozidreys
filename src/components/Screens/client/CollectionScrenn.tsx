import CardProduct from '#/components/CardProduct'
import DropdownIcon from '#/components/icons/DropdownIcon'
import TitleBar from '#/components/TitleBar'
import type { categoryType, productType } from '#/schema'
import { useMemo, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'

interface TypeFilter {
  type: string
  trie: 'croissant' | 'decroissant' | 'Tout'
}

function CollectionScreen({
  product,
  category,
}: {
  product: productType[]
  category: categoryType[]
}) {
  const [filter, setFilter] = useState<TypeFilter>({
    type: '',
    trie: 'Tout',
  })
  const skinTypes = [...new Set(category.flatMap((item) => item.type))]

  const filteredProducts = useMemo(() => {
    const matchingCategoryIds = new Set(
      category
        .filter((item) => item.type.includes(filter.type))
        .map((item) => item.id),
    )
    const filtered = filter.type
      ? product.filter((item) => matchingCategoryIds.has(item.category))
      : product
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
        <Filster
          category={skinTypes}
          filterCheckBox={filter.type}
          setFilterCheckBox={setFilter}
        />
      </aside>
      <AllCollections
        product={filteredProducts}
        fileterSelect={filter.trie}
        setFilterSelect={setFilter}
      />
    </main>
  )
}

export default CollectionScreen

const AllCollections = ({
  product,
  fileterSelect,
  setFilterSelect,
}: {
  product: productType[]
  fileterSelect: TypeFilter['trie']
  setFilterSelect: Dispatch<SetStateAction<TypeFilter>>
}) => {
  return (
    <section className="min-w-0">
      <div className="mb-5 flex flex-col gap-4 border-b border-[#e8ddd3] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <TitleBar suject="Nos" complement="produits" bar="right" />
          <p className="mt-2 text-sm text-[#8d817a]">
            {product.length} produit{product.length === 1 ? '' : 's'}
          </p>
        </div>
        <label className="relative flex w-full items-center rounded-lg border border-[#e8ddd3] bg-white px-3 sm:w-auto sm:min-w-56">
          <span className="sr-only">Trier les produits</span>
          <select
            value={fileterSelect}
            onChange={(event) =>
              setFilterSelect((previous) => ({
                ...previous,
                trie: event.target.value as TypeFilter['trie'],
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

const Filster = ({
  category,
  filterCheckBox,
  setFilterCheckBox,
}: {
  category: string[]
  filterCheckBox: string
  setFilterCheckBox: Dispatch<SetStateAction<TypeFilter>>
}) => {
  return (
    <section className="rounded-xl border border-[#e8ddd3] bg-[#faf8f6] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[#302724]">
          Type de peau
        </h2>
        {filterCheckBox && (
          <button
            type="button"
            onClick={() =>
              setFilterCheckBox((previous) => ({ ...previous, type: '' }))
            }
            className="text-xs text-[#a87968] underline underline-offset-2"
          >
            Effacer
          </button>
        )}
      </div>
      {category.length ? (
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-1">
          {category.map((type) => (
            <label
              key={type}
              className="flex cursor-pointer items-center gap-2 text-sm text-[#625650]"
            >
              <input
                checked={filterCheckBox === type}
                onChange={(event) =>
                  setFilterCheckBox((previous) => ({
                    ...previous,
                    type: event.target.checked ? type : '',
                  }))
                }
                type="checkbox"
                className="size-4 accent-[#a87968]"
              />
              <span>{type}</span>
            </label>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-sm text-[#8d817a]">
          Aucun filtre disponible.
        </p>
      )}
    </section>
  )
}
