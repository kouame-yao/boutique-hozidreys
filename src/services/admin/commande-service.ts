import { db } from '#/config/firebase'
import { ErrorServer } from '#/middlewares/validator'
import type { commandeType } from '#/schema'
import type { DocumentData, DocumentReference } from 'firebase/firestore'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  Timestamp,
  updateDoc,
} from 'firebase/firestore'

const collections = 'AdminOrders' as const

const createOrder = async (
  data: commandeType,
): Promise<DocumentReference<DocumentData, DocumentData>> => {
  if (!data.author) {
    throw new ErrorServer('Id manquant', 400)
  }

  const createdAt = data.created_at ?? new Date()

  return await addDoc(collection(db, collections), {
    ...data,
    created_at: createdAt,
  })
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
  const washingtonRef = doc(db, collections, data.id)

  return await updateDoc(washingtonRef, data)
}

const deleteOrder = async (docId: string) => {
  if (!docId) {
    throw new ErrorServer('Identifiant manquant', 400)
  }
  const docRef = doc(db, collections, docId)
  const docSnap = await getDoc(docRef)

  if (!docSnap.exists()) {
    throw new ErrorServer('Document inexistant', 400)
  }

  return await deleteDoc(docRef)
}
export { allOrder, createOrder, deleteOrder, updateOrder }
