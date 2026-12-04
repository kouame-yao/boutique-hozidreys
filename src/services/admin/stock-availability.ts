import { db } from '#/config/firebase'
import { ErrorServer } from '#/middlewares/validator'
import type { commandeType, stockMouvementType } from '#/schema'
import type { DocumentData } from 'firebase/firestore'
import { collection, doc, getDocs } from 'firebase/firestore'

const ordersCollection = 'AdminOrders' as const
const stockCollection = 'AdminStockMovement' as const
export const stockControlRef = doc(db, 'AdminStockControl', 'inventory')

type StoredOrder = commandeType & { stockDeducted?: boolean }

export const getAvailableStockByProduct = async (
  excludedOrderId?: string,
): Promise<Map<string, number>> => {
  const [stockSnapshot, orderSnapshot] = await Promise.all([
    getDocs(collection(db, stockCollection)),
    getDocs(collection(db, ordersCollection)),
  ])
  const physicalStock = new Map<string, number>()

  for (const stockDocument of stockSnapshot.docs) {
    const movement = stockDocument.data() as stockMouvementType
    const quantity = movement.quantity
    if (
      typeof movement.productId !== 'string' ||
      !Number.isFinite(quantity) ||
      quantity < 0 ||
      (movement.type !== 'Ajout' && movement.type !== 'Retrait')
    ) {
      throw new ErrorServer('Mouvement de stock invalide', 400)
    }

    const currentQuantity = physicalStock.get(movement.productId) ?? 0
    physicalStock.set(
      movement.productId,
      currentQuantity + (movement.type === 'Ajout' ? quantity : -quantity),
    )
  }

  const reservedStock = new Map<string, number>()
  for (const orderDocument of orderSnapshot.docs) {
    if (orderDocument.id === excludedOrderId) continue
    const order = orderDocument.data() as StoredOrder
    if (
      order.stockDeducted !== false ||
      order.status === 'Annulée' ||
      order.status === 'Livrée'
    ) {
      continue
    }

    for (const item of order.items) {
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        throw new ErrorServer('Quantité de commande enregistrée invalide', 400)
      }
      reservedStock.set(
        item.productId,
        (reservedStock.get(item.productId) ?? 0) + item.quantity,
      )
    }
  }

  return new Map(
    [...physicalStock].map(([productId, quantity]) => [
      productId,
      Math.max(0, quantity - (reservedStock.get(productId) ?? 0)),
    ]),
  )
}

export const assertStockAvailable = (
  items: commandeType['items'],
  availableStock: Map<string, number>,
) => {
  const requestedByProduct = new Map<
    string,
    { productName: string; quantity: number }
  >()
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new ErrorServer('Quantité de commande invalide', 400)
    }
    const requested = requestedByProduct.get(item.productId)
    requestedByProduct.set(item.productId, {
      productName: requested?.productName ?? item.productName,
      quantity: (requested?.quantity ?? 0) + item.quantity,
    })
  }

  for (const [productId, requested] of requestedByProduct) {
    const available = availableStock.get(productId) ?? 0
    if (requested.quantity > available) {
      throw new ErrorServer(
        `Stock insuffisant pour ${requested.productName}. Réduisez la quantité dans votre panier et réessayez.`,
        400,
      )
    }
  }
}

export const nextStockControlRevision = (snapshot: {
  data: () => DocumentData | undefined
}) => {
  const revision = snapshot.data()?.revision
  return typeof revision === 'number' && Number.isSafeInteger(revision)
    ? revision + 1
    : 1
}
