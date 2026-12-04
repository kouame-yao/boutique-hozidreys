import ShoopingIcon from '#/components/icons/ShoopingIcon'
import type { productType } from '#/schema'
import { toast } from 'sonner'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface typeProd {
  productId: string
  productName: string
  quantity: number
}

type newProductInCart = Omit<typeProd, 'quantity'>

interface producStateProps {
  cart: typeProd[]
  addProdCart: (value: newProductInCart, maxQuantity?: number) => void
  updateProdCart: (productId: string, quantity: number) => void
  deleteProdCart: (id: string) => void
  clearCart: () => void
  total?: ({
    cart,
    product,
  }: {
    cart: typeProd[]
    product: productType[]
  }) => number
}

export const useStoreCart = create<producStateProps>()(
  persist(
    (set) => ({
      cart: [],
      addProdCart: (value: newProductInCart, maxQuantity?: number) => {
        set(({ cart }) => {
          const existe = cart.find((prod) => prod.productId === value.productId)
          if (
            maxQuantity !== undefined &&
            (existe?.quantity ?? 0) >= maxQuantity
          ) {
            toast.error('La quantité maximale disponible est déjà dans votre panier.')
            return { cart }
          }
          if (existe) {
            toast.success('+1 QTe ajouter au parnier', {
              description: (
                <div className="text-blue-400">
                  Produit déjà dans le parnier
                </div>
              ),
            })
            return {
              cart: cart.map((prod) =>
                prod.productId === value.productId
                  ? { ...prod, quantity: Number(prod.quantity) + 1 }
                  : prod,
              ),
            }
          }
          toast.success('Produit ajouter au parnier', {
            description: <ShoopingIcon />,
          })
          return { cart: [...cart, { ...value, quantity: 1 }] }
        })
      },
      updateProdCart: (productId: string, quantity: number) => {
        set(({ cart }) => ({
          cart: cart.map((prod) =>
            prod.productId === productId ? { ...prod, quantity } : prod,
          ),
        }))
      },
      deleteProdCart: (id: string) => {
        set(({ cart }) => ({
          cart: cart.filter((prod) => prod.productId !== id),
        }))
      },
      clearCart: () => {
        set({ cart: [] })
      },

      total({ cart, product }) {
        return cart
          .map((prod) => {
            return product.reduce((sum, el) => {
                const promotionalPrice = el.promotionalPrice ?? 0
                const price =
                  promotionalPrice > 0 && promotionalPrice < el.price
                    ? promotionalPrice
                    : el.price
              return el.id === prod.productId
                ? Number(price) * Number(prod.quantity)
                : sum
            }, 0)
          })
          .reduce((total, item) => total + item, 0)
      },
    }),

    { name: 'cartStoreProduct' },
  ),
)
