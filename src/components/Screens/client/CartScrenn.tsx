import ProductImage from '#/components/ProductImage'
import TitleBar from '#/components/TitleBar'
import { useAuth } from '#/hook/auth'
import type { productType } from '#/schema'
import { useStoreCart } from '#/store/productStore'
import type { typeProd } from '#/store/productStore'
import { Link } from '@tanstack/react-router'
import { ShoppingBag, Trash2 } from 'lucide-react'

function CartScrenn({ product }: { product: productType[] }) {
  const { cart, deleteProdCart, updateProdCart, total } = useStoreCart()
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0)
  const cartTotal = total?.({ cart, product }) ?? 0

  return (
    <main className="w-full pb-16 pt-6 lg:pt-10">
      <div className="mb-7 border-b border-[#e8ddd3] pb-5">
        <TitleBar suject="Votre" complement="panier" bar="right" />
        {cart.length > 0 && (
          <p className="mt-2 text-sm text-[#8d817a]">
            {totalItems} article{totalItems === 1 ? '' : 's'}
          </p>
        )}
      </div>
      {cart.length === 0 ? (
        <EmptyCart />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
          <ShoopListsCard
            cart={cart}
            product={product}
            deleteProdCart={deleteProdCart}
            updateProdCart={updateProdCart}
          />
          <CartTotals Total={cartTotal} totalItems={totalItems} />
        </div>
      )}
    </main>
  )
}

export default CartScrenn

function EmptyCart() {
  return (
    <section className="rounded-xl border border-[#e8ddd3] bg-[#faf8f6] px-5 py-12 text-center sm:py-16">
      <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-white text-[#a87968]">
        <ShoppingBag size={24} />
      </span>
      <h2 className="prata mt-5 text-xl text-[#302724] sm:text-2xl">
        Votre panier est vide
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#8d817a]">
        Découvrez les soins de la boutique et ajoutez vos favoris à votre
        sélection.
      </p>
      <Link
        to="/collection"
        className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-[#302724] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#51413a]"
      >
        Découvrir la boutique
      </Link>
    </section>
  )
}

function ShoopListsCard({
  cart,
  product,
  deleteProdCart,
  updateProdCart,
}: {
  cart: typeProd[]
  product: productType[]
  deleteProdCart: (id: string) => void
  updateProdCart: (productId: string, quantity: number) => void
}) {
  return (
    <section aria-label="Articles dans votre panier" className="space-y-3">
      {cart.map((cartItem) => {
        const cartProduct = product.find(
          (item) => item.id === cartItem.productId,
        )

        if (!cartProduct) {
          return (
            <article
              key={cartItem.productId}
              className="flex items-center justify-between gap-4 rounded-xl border border-[#e8ddd3] bg-white p-4"
            >
              <p className="text-sm text-[#71655e]">
                {cartItem.productName} · Produit indisponible
              </p>
              <RemoveFromCart
                productName={cartItem.productName}
                onRemove={() => deleteProdCart(cartItem.productId)}
              />
            </article>
          )
        }

        const hasPromotion =
          (cartProduct.promotionalPrice ?? 0) > 0 &&
          (cartProduct.promotionalPrice ?? 0) < cartProduct.price
        const unitPrice = hasPromotion
          ? (cartProduct.promotionalPrice ?? cartProduct.price)
          : cartProduct.price
        const lineTotal = unitPrice * cartItem.quantity
        const availableStock = Math.max(
          0,
          Math.floor(cartProduct.stock ?? 0),
        )

        return (
          <article
            key={cartItem.productId}
            className="grid grid-cols-[88px_minmax(0,1fr)] gap-4 rounded-xl border border-[#e8ddd3] bg-white p-3 sm:grid-cols-[112px_minmax(0,1fr)] sm:gap-5 sm:p-4"
          >
            <Link
              to="/product/$producttId"
              params={{ producttId: cartItem.productId }}
              aria-label={`Voir ${cartProduct.name}`}
              className="aspect-[4/5] overflow-hidden rounded-lg bg-[#f7f0eb]"
            >
              <ProductImage
                src={cartProduct.images?.[0]}
                alt={cartProduct.name}
                width={320}
                className="h-full w-full object-contain p-2"
              />
            </Link>
            <div className="flex min-w-0 flex-col justify-center">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    to="/product/$producttId"
                    params={{ producttId: cartItem.productId }}
                    className="prata line-clamp-2 text-base leading-6 text-[#302724] hover:text-[#a87968] sm:text-lg"
                  >
                    {cartProduct.name}
                  </Link>
                  {cartProduct.sku && (
                    <p className="mt-1 text-xs text-[#8d817a]">
                      Réf. {cartProduct.sku}
                    </p>
                  )}
                </div>
                <RemoveFromCart
                  productName={cartProduct.name}
                  onRemove={() => deleteProdCart(cartItem.productId)}
                />
              </div>

              <div className="mt-4 flex flex-col gap-3 border-t border-[#f3efeb] pt-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <p className="text-sm font-medium text-[#302724]">
                      {unitPrice.toLocaleString('fr-FR')} FCFA
                    </p>
                    <span className="text-xs text-[#8d817a]">par unité</span>
                    {hasPromotion && (
                      <p className="text-xs text-[#8d817a] line-through">
                        {cartProduct.price.toLocaleString('fr-FR')} FCFA
                      </p>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#a87968]">
                    Total : {lineTotal.toLocaleString('fr-FR')} FCFA
                  </p>
                </div>
                <div className="flex flex-col items-start gap-1">
                  <label className="flex items-center gap-2 text-xs text-[#71655e]">
                    Quantité
                    <input
                      value={cartItem.quantity}
                      type="number"
                      min={1}
                      step={1}
                      aria-label={`Quantité de ${cartProduct.name}`}
                      onChange={(event) => {
                        const quantity = Number(event.target.value)
                        if (
                          Number.isInteger(quantity) &&
                          quantity > 0 &&
                          quantity <= availableStock
                        ) {
                          updateProdCart(cartItem.productId, quantity)
                        }
                      }}
                      className="h-10 w-20 rounded-lg border border-[#e8ddd3] bg-white px-2 text-center text-sm text-[#302724] outline-none focus:border-[#a87968] disabled:cursor-not-allowed disabled:bg-[#f7f0eb]"
                    />
                  </label>
                  {cartItem.quantity > availableStock && (
                    <p className="text-xs text-red-700">
                      Quantité indisponible. Réduisez-la ou retirez le produit.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </article>
        )
      })}
    </section>
  )
}

function RemoveFromCart({
  productName,
  onRemove,
}: {
  productName: string
  onRemove: () => void
}) {
  return (
    <button
      type="button"
      aria-label={`Supprimer ${productName} du panier`}
      onClick={onRemove}
      className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[#eee8e2] text-[#8d817a] transition hover:border-[#d8b8aa] hover:bg-[#fbefed] hover:text-[#ad625a]"
    >
      <Trash2 size={16} />
    </button>
  )
}

function CartTotals({
  Total,
  totalItems,
}: {
  Total: number
  totalItems: number
}) {
  const { user } = useAuth()

  return (
    <aside className="h-fit rounded-xl border border-[#e8ddd3] bg-[#faf8f6] p-5 sm:p-6 lg:sticky lg:top-6">
      <h2 className="prata text-xl text-[#302724]">Résumé de commande</h2>
      <p className="mt-1 text-sm text-[#8d817a]">
        {totalItems} article{totalItems === 1 ? '' : 's'}
      </p>
      <div className="mt-5 flex items-center justify-between border-t border-[#e8ddd3] pt-4 text-sm">
        <span className="text-[#625650]">Total des produits</span>
        <span className="font-semibold text-[#302724]">
          {Total.toLocaleString('fr-FR')} FCFA
        </span>
      </div>
      <p className="mt-2 text-xs leading-5 text-[#8d817a]">
        Hors frais de livraison, calculés à l’étape suivante.
      </p>
      <Link
        to={user ? '/delivery' : '/login'}
        className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-[#302724] px-4 py-3 text-center text-sm font-medium text-white transition hover:bg-[#51413a]"
      >
        {user ? 'Passer à la commande' : 'Se connecter pour commander'}
      </Link>
      <Link
        to="/collection"
        className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-[#e8ddd3] bg-white px-4 py-2.5 text-center text-sm font-medium text-[#625650] transition hover:border-[#c6a18f] hover:text-[#302724]"
      >
        Continuer mes achats
      </Link>
    </aside>
  )
}
