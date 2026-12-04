import ProductImage from '#/components/ProductImage'
import type { productType } from '#/schema'
import { useStoreCart } from '#/store/productStore'
import { Link, useRouterState } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import type { MouseEvent } from 'react'

const gridColumns = {
  'col-2': 'sm:grid-cols-2',
  'col-3': 'sm:grid-cols-2 lg:grid-cols-3',
  'col-4': 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
  'col-5': 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
} as const

export default function CardProduct({
  data,
  view = 'col-4',
  mobileTwoColumns = false,
}: {
  data: productType[]
  view?: keyof typeof gridColumns
  mobileTwoColumns?: boolean
}) {
  const { addProdCart, cart } = useStoreCart()
  const [openingProduct, setOpeningProduct] = useState<string | null>(null)
  const isNavigating = useRouterState({
    select: (state) => state.isLoading,
  })

  const handleProductOpen = (
    event: MouseEvent<HTMLAnchorElement>,
    productName: string,
  ) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }

    setOpeningProduct(productName)
  }

  return (
    <>
      <div
        className={`grid ${mobileTwoColumns ? 'grid-cols-2' : 'grid-cols-1'} ${gridColumns[view]} gap-4 sm:gap-5 lg:gap-6`}
      >
        {data.map((product) => {
          if (!product.id) return null

          const productId = product.id
          const stock = product.stock ?? 0
          const isAvailable = stock > 0
          const isAtStockLimit =
            (cart.find((item) => item.productId === productId)?.quantity ?? 0) >=
            stock
          const hasPromotion =
            (product.promotionalPrice ?? 0) > 0 &&
            (product.promotionalPrice ?? 0) < product.price
          const price = hasPromotion
            ? (product.promotionalPrice ?? product.price)
            : product.price

          return (
            <article
              key={product.id}
              className={`group min-w-0 overflow-hidden rounded-xl border border-[#e8ddd3] bg-white transition-colors duration-200 hover:border-[#c6a18f] ${
                mobileTwoColumns
                  ? 'block'
                  : 'grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:block'
              }`}
            >
              <Link
                to="/product/$producttId"
                params={{ producttId: productId }}
                aria-label={`Voir la fiche de ${product.name}`}
                onClick={(event) => handleProductOpen(event, product.name)}
                className="block"
              >
                <div
                  className={`relative overflow-hidden bg-[#f7f0eb] ${
                    mobileTwoColumns
                      ? 'aspect-[4/3]'
                      : 'h-full min-h-40 sm:aspect-[4/3] sm:h-auto'
                  }`}
                >
                  <ProductImage
                    src={product.images?.[0]}
                    alt={product.name}
                    width={720}
                    className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.02] sm:p-4"
                  />
                  {hasPromotion && (
                    <span className="absolute left-2 top-2 rounded-sm border border-[#eadbd0] bg-white/95 px-2 py-1 text-[9px] font-medium uppercase tracking-wide text-[#a87968] sm:left-3 sm:top-3 sm:px-2.5 sm:text-[10px]">
                      Promotion
                    </span>
                  )}
                </div>
              </Link>
              <div
                className={`space-y-3 px-3 py-3 sm:px-4 sm:pb-4 sm:pt-3 ${
                  mobileTwoColumns
                    ? 'border-t border-[#eee8e2]'
                    : 'flex flex-col justify-center border-l border-[#eee8e2] sm:border-l-0 sm:border-t'
                }`}
              >
                <div>
                  <Link
                    to="/product/$producttId"
                    params={{ producttId: productId }}
                    onClick={(event) => handleProductOpen(event, product.name)}
                    className="prata line-clamp-2 min-h-11 text-base leading-6 text-[#302724] hover:text-[#a87968]"
                  >
                    {product.name}
                  </Link>
                </div>
                <div className="flex min-h-9 items-center justify-between gap-2 border-t border-[#f3efeb] pt-2">
                  <div>
                    {hasPromotion && (
                      <p className="text-[11px] leading-4 text-[#8d817a] line-through">
                        {product.price.toLocaleString('fr-FR')} FCFA
                      </p>
                    )}
                    <p className="text-sm font-medium text-[#302724]">
                      {price.toLocaleString('fr-FR')} FCFA
                    </p>
                  </div>
                  <span
                    className={`flex shrink-0 items-center gap-1 text-[10px] uppercase tracking-wide sm:text-[11px] ${
                      isAvailable ? 'text-[#6b8060]' : 'text-[#ad625a]'
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        isAvailable ? 'bg-[#5b7655]' : 'bg-[#ad625a]'
                      }`}
                    />
                    {isAvailable ? 'En stock' : 'Épuisé'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!isAvailable || isAtStockLimit}
                  onClick={() => {
                    if (!isAvailable || isAtStockLimit) return
                    addProdCart({
                      productId,
                      productName: product.name,
                    }, stock)
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#302724] px-3 py-2.5 text-xs font-medium tracking-wide text-white transition hover:bg-[#51413a] disabled:cursor-not-allowed disabled:bg-[#d8d1cc]"
                >
                  <Plus size={15} />
                  {!isAvailable
                    ? 'Indisponible'
                    : isAtStockLimit
                      ? 'Quantité maximale atteinte'
                      : 'Ajouter au panier'}
                </button>
              </div>
            </article>
          )
        })}
      </div>
      {openingProduct && isNavigating && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#302724]/20 p-4 backdrop-blur-[2px]"
        >
          <div className="flex min-w-60 flex-col items-center rounded-xl border border-[#e8ddd3] bg-white/95 px-8 py-6 text-center shadow-lg">
            <span
              aria-hidden="true"
              className="size-9 animate-spin rounded-full border-[3px] border-[#eadbd0] border-t-[#a87968]"
            />
            <p className="mt-4 text-sm font-medium text-[#302724]">
              Ouverture du produit
            </p>
            <p className="mt-1 max-w-56 truncate text-xs text-[#8d817a]">
              {openingProduct}
            </p>
          </div>
        </div>
      )}
    </>
  )
}
