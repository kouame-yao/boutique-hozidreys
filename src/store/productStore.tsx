import type { productType } from '#/schema'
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
  addProdCart: (value: newProductInCart) => void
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
      addProdCart: (value: newProductInCart) => {
        set(({ cart }) => {
          const existe = cart.find((prod) => prod.productId === value.productId)
          if (existe) {
            return {
              cart: cart.map((prod) =>
                prod.productId === value.productId
                  ? { ...prod, quantity: Number(prod.quantity) + 1 }
                  : prod,
              ),
            }
          }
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
              const price =
                el.promotionalPrice === 0 ? el.price : el.promotionalPrice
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
