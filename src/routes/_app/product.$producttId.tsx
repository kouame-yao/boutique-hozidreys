import CardProduct from '#/components/CardProduct'
import ProductImage from '#/components/ProductImage'
import TitleBar from '#/components/TitleBar'
import { usePublicCat } from '#/hook/admin-query-hook/categorie'
import { usePublicProd } from '#/hook/admin-query-hook/product'
import type { productType } from '#/schema'
import { publicAllProductFn } from '#/servers/catalog-server'
import { useStoreCart } from '#/store/productStore'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { Check, Package, ShoppingBag } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

export const Route = createFileRoute('/_app/product/$producttId')({
  component: RouteComponent,
  loader: async ({ params }) => {
    const data = await publicAllProductFn()
    const product = data.find((item) => item.id === params.producttId)
    if (!product) throw redirect({ to: '/' })
    return product
  },
})

function RouteComponent() {
  const product = Route.useLoaderData()
  const allProducts = usePublicProd()
  const allCategories = usePublicCat()
  const relatedProducts =
    allProducts.data?.filter((item) => item.id !== product.id) ?? []
  const categoryName = allCategories.data?.find(
    (category) => category.id === product.category,
  )?.name

  return (
    <main className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8 lg:pt-12">
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
        <ViewProductImage
          images={product.images ?? []}
          productName={product.name}
        />
        <DetailProduct productDetail={product} categoryName={categoryName} />
      </div>
      {relatedProducts.length > 0 && (
        <RelateProduct product={relatedProducts} />
      )}
    </main>
  )
}

function ViewProductImage({
  images,
  productName,
}: {
  images: string[]
  productName: string
}) {
  const [activeIndex, setActiveIndex] = useState(0)
  const activeImage = images[activeIndex] ?? images[0]

  return (
    <section
      aria-label={`Photos de ${productName}`}
      className="grid gap-3 sm:grid-cols-[76px_minmax(0,1fr)]"
    >
      {images.length > 0 && (
        <div className="order-2 flex gap-2 overflow-x-auto sm:order-1 sm:flex-col">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Afficher la photo ${index + 1} de ${productName}`}
              aria-pressed={activeIndex === index}
              className={`size-[68px] shrink-0 overflow-hidden rounded-xl border bg-white p-1 transition sm:size-[76px] ${
                activeIndex === index
                  ? 'border-[#a87968] ring-2 ring-[#a87968]/20'
                  : 'border-[#eee8e2] hover:border-[#c6a18f]'
              }`}
            >
              <ProductImage
                src={image}
                alt={`${productName}, photo ${index + 1}`}
                width={240}
                className="h-full w-full rounded-lg object-contain"
              />
            </button>
          ))}
        </div>
      )}
      <div className="order-1 aspect-[4/5] min-w-0 overflow-hidden rounded-2xl bg-[#f7f3f0] sm:order-2">
        <ProductImage
          src={activeImage}
          alt={productName}
          width={1600}
          loading="eager"
          className="h-full w-full object-contain p-4 sm:p-8"
        />
      </div>
    </section>
  )
}

function DetailProduct({
  productDetail,
  categoryName,
}: {
  productDetail: productType
  categoryName?: string
}) {
  const { addProdCart, cart } = useStoreCart()
  const stock = productDetail.stock ?? 0
  const isAvailable = stock > 0
  const quantityInCart =
    cart.find((item) => item.productId === productDetail.id)?.quantity ?? 0
  const isAtStockLimit = quantityInCart >= stock
  const promotionalPrice = productDetail.promotionalPrice ?? 0
  const hasPromotion =
    promotionalPrice > 0 && promotionalPrice < productDetail.price
  const displayedPrice = hasPromotion ? promotionalPrice : productDetail.price

  return (
    <section className="flex flex-col lg:sticky lg:top-8">
      <div className="flex flex-wrap items-center gap-2">
        {categoryName && (
          <span className="rounded-full bg-[#f7f0eb] px-3 py-1 text-xs font-medium text-[#765f53]">
            {categoryName}
          </span>
        )}
        {productDetail.sku && (
          <span className="text-xs tracking-wide text-[#8d817a]">
            Réf. {productDetail.sku}
          </span>
        )}
      </div>
      <h1 className="mt-4 text-2xl font-semibold leading-tight text-[#302724] sm:text-3xl lg:text-4xl">
        {productDetail.name}
      </h1>
      <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="text-2xl font-semibold text-[#302724] sm:text-3xl">
          {displayedPrice.toLocaleString('fr-FR')} FCFA
        </p>
        {hasPromotion && (
          <>
            <p className="text-base text-[#8d817a] line-through">
              {productDetail.price.toLocaleString('fr-FR')} FCFA
            </p>
            <span className="rounded-full bg-[#fbefed] px-2.5 py-1 text-xs font-medium text-[#ad625a]">
              Offre spéciale
            </span>
          </>
        )}
      </div>
      <p
        className={`mt-4 inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-sm ${
          isAvailable
            ? 'bg-[#edf4eb] text-[#5b7655]'
            : 'bg-[#fbefed] text-[#ad625a]'
        }`}
      >
        {isAvailable ? <Check size={15} /> : <Package size={15} />}
        {isAvailable ? 'En stock' : 'Actuellement indisponible'}
      </p>
      <p className="mt-6 whitespace-pre-line text-sm leading-7 text-[#625650] sm:text-base">
        {productDetail.description?.trim() ||
          'Les informations détaillées sur ce produit seront bientôt disponibles.'}
      </p>
      <button
        type="button"
        disabled={!productDetail.id || !isAvailable || isAtStockLimit}
        onClick={() => {
          if (!productDetail.id || !isAvailable || isAtStockLimit) return
          addProdCart({
            productId: productDetail.id,
            productName: productDetail.name,
          }, stock)
          toast.success(`${productDetail.name} ajouté au panier`)
        }}
        className="mt-7 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#302724] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#51413a] disabled:cursor-not-allowed disabled:bg-[#d8d1cc] sm:w-fit sm:min-w-60"
      >
        <ShoppingBag size={17} />
        {!isAvailable
          ? 'Indisponible'
          : isAtStockLimit
            ? 'Quantité maximale atteinte'
            : 'Ajouter au panier'}
      </button>
      {(productDetail.ingredients || productDetail.usageInstructions) && (
        <div className="mt-8 space-y-5 border-t border-[#eee8e2] pt-6">
          {productDetail.ingredients && (
            <div>
              <h2 className="text-sm font-semibold text-[#302724]">
                Ingrédients
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#71655e]">
                {productDetail.ingredients}
              </p>
            </div>
          )}
          {productDetail.usageInstructions && (
            <div>
              <h2 className="text-sm font-semibold text-[#302724]">
                Conseils d’utilisation
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#71655e]">
                {productDetail.usageInstructions}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

function RelateProduct({ product }: { product: productType[] }) {
  return (
    <section className="mt-20 border-t border-[#eee8e2] pt-12 sm:mt-24">
      <div className="mb-8 text-center">
        <TitleBar suject="À découvrir" complement="aussi" bar="right" />
      </div>
      <CardProduct view="col-5" data={product} />
    </section>
  )
}
