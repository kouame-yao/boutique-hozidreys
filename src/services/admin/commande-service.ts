import { db } from '#/config/firebase'
import { ErrorServer } from '#/middlewares/validator'
import type { commandeType } from '#/schema'
import {
  assertStockAvailable,
  getAvailableStockByProduct,
  nextStockControlRevision,
  stockControlRef,
} from '#/services/admin/stock-availability'
import type { DocumentData, DocumentReference } from 'firebase/firestore'
import {
  collection,
  doc,
  getDocs,
  runTransaction,
  Timestamp,
} from 'firebase/firestore'

const collections = 'AdminOrders' as const
const stockCollection = 'AdminStockMovement' as const
type StoredOrder = commandeType & { stockDeducted?: boolean }

const createOrder = async (
  data: commandeType,
): Promise<DocumentReference<DocumentData, DocumentData>> => {
  if (!data.author) {
    throw new ErrorServer('Id manquant', 400)
  }

  if (
    data.items.some(
      ({ quantity }) => !Number.isInteger(quantity) || quantity <= 0,
    )
  ) {
    throw new ErrorServer('Quantité de commande invalide', 400)
  }
  if (data.status !== 'Nouvelle') {
    throw new ErrorServer(
      'Une nouvelle commande doit commencer au statut « Nouvelle »',
      400,
    )
  }

  const createdAt = data.created_at ?? new Date()
  const orderRef = doc(collection(db, collections))
  await runTransaction(db, async (transaction) => {
    const controlSnapshot = await transaction.get(stockControlRef)
    const availableStock = await getAvailableStockByProduct()
    assertStockAvailable(data.items, availableStock)

    transaction.set(stockControlRef, {
      revision: nextStockControlRevision(controlSnapshot),
    })
    transaction.set(orderRef, {
      ...data,
      created_at: createdAt,
      stockDeducted: false,
    })
  })
  return orderRef
}

const allOrder = async (): Promise<commandeType[]> => {
  const querySnapshot = await getDocs(collection(db, collections))

  const table: commandeType[] = []
  querySnapshot.forEach((docs) => {
    const data = docs.data()
    const createdAt =
      data.created_at instanceof Timestamp
        ? data.created_at.toDate()
        : data.created_at instanceof Date
          ? data.created_at
          : typeof data.created_at === 'string' ||
              typeof data.created_at === 'number'
            ? new Date(data.created_at)
            : undefined

    table.push({
      id: docs.id,
      ...data,
      created_at: createdAt,
      updated_at:
        data.update_at instanceof Timestamp
          ? data.update_at.toDate()
          : data.update_at,
    } as commandeType)
  })

  return table
}

const updateOrder = async (data: Partial<commandeType>) => {
  if (!data.id) {
    throw new ErrorServer('Identifiant manquant', 400)
  }
  const { id, ...updates } = data
  if (Object.keys(updates).length === 0) {
    throw new ErrorServer('Aucune modification fournie', 400)
  }

  const orderRef = doc(db, collections, id)
  await runTransaction(db, async (transaction) => {
    const orderSnapshot = await transaction.get(orderRef)
    const controlSnapshot = await transaction.get(stockControlRef)
    if (!orderSnapshot.exists()) {
      throw new ErrorServer('Document inexistant', 400)
    }

    const existingOrder = orderSnapshot.data() as StoredOrder
    if (
      existingOrder.status === 'Livrée' &&
      updates.status !== undefined &&
      updates.status !== 'Livrée'
    ) {
      throw new ErrorServer(
        'Une commande livrée ne peut plus changer de statut',
        400,
      )
    }

    const newStatus = updates.status ?? existingOrder.status
    const shouldRestoreStock =
      existingOrder.status !== 'Annulée' &&
      newStatus === 'Annulée' &&
      existingOrder.stockDeducted !== false
    const shouldDeductStock =
      existingOrder.status !== 'Livrée' &&
      newStatus === 'Livrée' &&
      (existingOrder.stockDeducted === false ||
        (existingOrder.stockDeducted === undefined &&
          existingOrder.status === 'Annulée'))

    if (shouldDeductStock) {
      const availableStock = await getAvailableStockByProduct(id)
      assertStockAvailable(existingOrder.items, availableStock)
    }

    let stockDeductedUpdate: boolean | undefined
    if (shouldRestoreStock || shouldDeductStock) {
      if (!existingOrder.author) {
        throw new ErrorServer(
          'Auteur de la commande manquant, impossible de mettre à jour le stock',
          400,
        )
      }

      for (const item of existingOrder.items) {
        const stockRef = doc(collection(db, stockCollection))
        transaction.set(stockRef, {
          author: existingOrder.author,
          productId: item.productId,
          productName: item.productName,
          type: shouldRestoreStock ? 'Ajout' : 'Retrait',
          quantity: item.quantity,
          description: shouldRestoreStock
            ? `Retour au stock suite à l’annulation de la commande ${id}`
            : `Déduction liée à la livraison de la commande ${id}`,
          created_at: new Date(),
        })
      }
      stockDeductedUpdate = shouldDeductStock
    } else if (
      existingOrder.status === 'Annulée' &&
      newStatus !== 'Annulée' &&
      existingOrder.stockDeducted === undefined
    ) {
      stockDeductedUpdate = false
    }

    transaction.set(stockControlRef, {
      revision: nextStockControlRevision(controlSnapshot),
    })
    transaction.update(orderRef, {
      ...updates,
      ...(stockDeductedUpdate === undefined
        ? {}
        : { stockDeducted: stockDeductedUpdate }),
    })
  })
  return orderRef
}

const deleteOrder = async (docId: string) => {
  if (!docId) {
    throw new ErrorServer('Identifiant manquant', 400)
  }
  const orderRef = doc(db, collections, docId)
  await runTransaction(db, async (transaction) => {
    const orderSnapshot = await transaction.get(orderRef)
    const controlSnapshot = await transaction.get(stockControlRef)
    if (!orderSnapshot.exists()) {
      throw new ErrorServer('Document inexistant', 400)
    }

    const order = orderSnapshot.data() as StoredOrder
    transaction.set(stockControlRef, {
      revision: nextStockControlRevision(controlSnapshot),
    })
    transaction.delete(orderRef)

    if (order.status !== 'Annulée' && order.stockDeducted !== false) {
      if (!order.author) {
        throw new ErrorServer(
          'Auteur de la commande manquant, impossible de mettre à jour le stock',
          400,
        )
      }

      for (const item of order.items) {
        const stockRef = doc(collection(db, stockCollection))
        transaction.set(stockRef, {
          author: order.author,
          productId: item.productId,
          productName: item.productName,
          type: 'Ajout',
          quantity: item.quantity,
          description: `Retour au stock suite à la suppression de la commande ${docId}`,
          created_at: new Date(),
        })
      }
    }
  })
}
export { allOrder, createOrder, deleteOrder, updateOrder }
