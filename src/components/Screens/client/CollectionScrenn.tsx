import CardProduct from '#/components/CardProduct'
import DropdownIcon from '#/components/icons/DropdownIcon'
import TitleBar from '#/components/TitleBar'
import type { categoryType, productType } from '#/schema'
import { useMemo, useState   } from 'react'
import type {Dispatch, SetStateAction} from 'react';

interface typeFilter {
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
  const [filter, setFilter] = useState<typeFilter>({
    type: '',
    trie: 'Tout',
  })
  const catType = [...new Set(category.flatMap((cat) => cat.type))]

  const filterProdcut = useMemo(() => {
    const catTypes = category
      .filter((cat) => cat.type.includes(filter.type))
      .map((cat) => cat.id)

    const filtered = filter.type
      ? product.filter((prod) => catTypes.includes(prod.category))
      : product
    const result = [...filtered]
    if (filter.trie !== 'Tout') {
      result.sort((a, b) =>
        filter.trie === 'croissant'
          ? Number(a.price) - Number(b.price)
          : Number(b.price) - Number(a.price),
      )
    }
    return result
  }, [filter, product, category])

  return (
    <div className="grid md:flex mb-[371px] gap-x-[40px] ">
      <div className=" w-full md:w-[315px] mt-14">
        <Filster
          category={catType}
          filterCheckBox={filter.type}
          setFilterCheckBox={setFilter}
        />
      </div>
      <AllCollections
        product={filterProdcut}
        fileterSelect={filter.trie}
        setFilterSelect={setFilter}
      />
    </div>
  )
}

export default CollectionScreen

const AllCollections = ({
  product,
  fileterSelect,
  setFilterSelect,
}: {
  product: productType[]
  fileterSelect: string
  setFilterSelect: Dispatch<SetStateAction<typeFilter>>
}) => {
  return (
    <div>
      <section className="grid md:grid-cols-2 mb-[18px] mt-[18px]">
        <TitleBar suject="All" complement="Collections" bar="right" />
        <div>
          <div
            onClick={() => {
              const select = document.getElementById(
                'select-collection',
              ) as HTMLSelectElement
              select.showPicker()
            }}
            className="border border-[#C8C8C8] p-2 flex items-center justify-between"
          >
            <select
              value={fileterSelect}
              onChange={(e) =>
                setFilterSelect((prev) => ({
                  ...prev,
                  trie: e.target.value.trim() as typeFilter['trie'],
                }))
              }
              id="select-collection"
              className="appearance-none outline-none w-full "
            >
              <option value="Tout">Trier par : Tout prix</option>
              <option value="croissant">Trier par : prix croissant</option>
              <option value="decroissant">Trier par : prix décroissant</option>
            </select>
            <label
              onClick={() => {
                const select = document.getElementById(
                  'select-collection',
                ) as HTMLSelectElement
                select.showPicker()
              }}
              htmlFor="select-collection"
            >
              <DropdownIcon />
            </label>
          </div>
        </div>
      </section>
      <section>
        <CardProduct view="col-4" data={product} />
      </section>
    </div>
  )
}

const Filster = ({
  category,
  filterCheckBox,
  setFilterCheckBox,
}: {
  category: string[]
  filterCheckBox: string
  setFilterCheckBox: Dispatch<SetStateAction<typeFilter>>
}) => {
  return (
    <main className="grid gap-y-[23px] ">
      <section className="border border-[#C8C8C8] px-[23px] ">
        <h1 className="mt-[14px] ">TYPE DE PEAU</h1>
        <div className="grid gap-y-[13px] mt-[16px] mb-[24px] ">
          {category.map((types) => (
            <div key={types} className="flex gap-[11px]  ">
              <input
                checked={filterCheckBox === types}
                onChange={(e) =>
                  setFilterCheckBox((prev) => ({
                    ...prev,
                    type: e.target.checked ? types : '',
                  }))
                }
                type="checkbox"
                className="w-4"
              />
              <span>{types}</span>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}
