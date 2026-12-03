import { createFileRoute } from '@tanstack/react-router'
import { useMemo } from 'react'

export const Route = createFileRoute('/exo')({
  component: RouteComponent,
})
const product = [
  { id: 1, name: 'Banane', prix: 500 },
  { id: 2, name: 'Orange', prix: 400 },
  { id: 3, name: 'Mangue', prix: 300 },
  { id: 4, name: 'Citron', prix: 200 },
]

const stockMouvement = [
  { productId: 1, quantity: 10, type: 'ajout' },
  { productId: 1, quantity: 4, type: 'retrait' },
  { productId: 4, quantity: 5, type: 'retrait' },
  { productId: 1, quantity: 8, type: 'retrait' },
  { productId: 2, quantity: 4, type: 'retrait' },
  { productId: 2, quantity: 1, type: 'ajout' },
  { productId: 3, quantity: 9, type: 'ajout' },
  { productId: 4, quantity: 15, type: 'ajout' },
  { productId: 1, quantity: 30, type: 'ajout' },
  { productId: 2, quantity: 12, type: 'ajout' },
  { productId: 3, quantity: 6, type: 'retrait' },
  { productId: 1, quantity: 25, type: 'ajout' },
]
function RouteComponent() {
  const newStok = useMemo(() => {
    const st: Record<string, any> = {}
    for (const mouv of stockMouvement) {
      if (!st[mouv.productId]) {
        st[mouv.productId] = 0
      }
      if (mouv.type === 'ajout') st[mouv.productId] += mouv.quantity
      if (mouv.type === 'retrait') st[mouv.productId] -= mouv.quantity
    }
    return product.map((p) => {
      return {
        ...p,
        stock: st[p.id] as number,
      }
    })
  }, [product, stockMouvement])

  console.table(newStok)

  return <div>Hello "/exo"!</div>
}
