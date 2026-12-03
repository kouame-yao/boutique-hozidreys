import TrashIcon from '#/components/icons/TrashIcon'
import TitleBar from '#/components/TitleBar'
import type { productType } from '#/schema'
import { useStoreCart  } from '#/store/productStore'
import type {typeProd} from '#/store/productStore';
import { Link } from '@tanstack/react-router'

function CartScrenn({ product }: { product: productType[] }) {
  const { cart, deleteProdCart, updateProdCart, total } = useStoreCart()
  return (
    <main>
      <ShoopListsCard
        cart={cart}
        product={product}
        deleteProdCart={deleteProdCart}
        updateProdCart={updateProdCart}
      />
      {cart.length > 0 && (
        <div className="md:grid items-end justify-end">
          <CartTotals Total={total?.({ cart, product }) ?? 0} />
        </div>
      )}
    </main>
  )
}
export default CartScrenn

const ShoopListsCard = ({
  cart,
  product,
  deleteProdCart,
  updateProdCart,
}: {
  cart: typeProd[]
  product: productType[]
  deleteProdCart: (id: string) => void
  updateProdCart: (productId: string, quantity: number) => void
}) => {
  return (
    <main>
      <TitleBar suject="your" complement="cart" bar="right" />
      <div className="w-full bg-[#D1D1D1] h-[1px] mt-[13px] " />
      {cart.length === 0 && (
        <div className="py-12 text-center">
          <p className="mb-5 text-[#71655e]">Votre panier est vide.</p>
          <Link
            to="/collection"
            className="inline-block bg-black px-6 py-3 text-white"
          >
            Découvrir la boutique
          </Link>
        </div>
      )}
      {cart.map((prodCart) => {
        const newProd = product.find((prod) => prod.id === prodCart.productId)
        if (!newProd) return null

        return (
          <div
            key={prodCart.productId}
            className="border-b border-[#D1D1D1] py-[25px] "
          >
            <div className="flex gap-x-[23px] ">
              <img
                src={newProd.images?.[0] ?? ''}
                alt={newProd.name}
                width={'114px'}
                height={'131px'}
              />
              <div className="w-full">
                <p className="md:text-[22px] font-medium mb-[17px] ">
                  {newProd.name}
                </p>
                <div className="md:flex justify-between items-center ">
                  <div className="flex items-center gap-x-[29px] ">
                    <div className="badge badge-outline badge-primary md:hidden mb-1">
                      30 ml
                    </div>
                    <p className="md:text-[24px] font-light">
                      {newProd.promotionalPrice === 0
                        ? newProd.price
                        : newProd.promotionalPrice}{' '}
                      FCFA
                    </p>
                    <button className=" hidden md:block h-[50px] w-[100px] border border-[#DFDFDF] ">
                      30 ml
                    </button>
                  </div>

                  <input
                    value={prodCart.quantity}
                    type="number"
                    min={1}
                    step={1}
                    onChange={(e) => {
                      const quantity = Number(e.target.value)
                      if (Number.isInteger(quantity) && quantity > 0) {
                        updateProdCart(prodCart.productId, quantity)
                      }
                    }}
                    className="w-[140px] md:h-[50px] h-[40px]  border border-[#DFDFDF] outline-none px-3 "
                  />

                  <button
                    type="button"
                    aria-label={`Supprimer ${newProd.name} du panier`}
                    onClick={() => deleteProdCart(prodCart.productId)}
                    className="md:block"
                  >
                    <TrashIcon />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </main>
  )
}

const CartTotals = ({ Total }: { Total: number }) => {
  return (
    <div className="mt-[47px]">
      <TitleBar suject="cart" complement="totals" bar="right" />
      <div className="flex flex-col mt-[10px]">
        {/* <div className="py-2 border-b border-[#E5E5E5] md:w-[645px] flex items-center justify-between">
          <p className="md:text-[16px] font-medium ">Subtotal</p>
          <p className="md:text-[16px] font-medium ">12 500 FCFA</p>
        </div>
        <div className="py-2 border-b border-[#E5E5E5] md:w-[645px] flex items-center justify-between">
          <p className="md:text-[16px] font-medium ">Livraison</p>
          <p className="md:text-[16px] font-medium ">1 500 FCFA</p>
        </div> */}
        <div className="py-2 md:w-[645px] flex items-center justify-between">
          <p className="md:text-[16px] font-medium ">Total</p>
          <p className="md:text-[16px] font-medium ">
            {Total.toLocaleString('Fr-fr')} FCFA
          </p>
        </div>
      </div>
      <div className="text-center md:text-end mt-[48px] ">
        <Link to="/delivery">
          <button
            type="button"
            className="w-[262px] h-[58px] text-white bg-black"
          >
            Passer à la commande
          </button>
        </Link>
      </div>
    </div>
  )
}
