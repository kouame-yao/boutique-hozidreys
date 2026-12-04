import { db } from '#/config/firebase'
import { ErrorServer } from '#/middlewares/validator'
import type { productType, stockMouvementType } from '#/schema'
import type { DocumentData, DocumentReference } from 'firebase/firestore'
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  Timestamp,
  updateDoc,
} from 'firebase/firestore'

const collections = 'AdminProduct' as const
const collectionsStock = 'AdminStockMovement' as const

const createProduct = async (
  data: productType,
): Promise<DocumentReference<DocumentData, DocumentData>> => {
  if (!data.author) {
    throw new ErrorServer('Id manquant', 400)
  }

  return await addDoc(collection(db, collections), {
    ...data,
    archived: false,
  })
}

const allProduct = async (): Promise<productType[]> => {
  const querySnapshot = await getDocs(collection(db, collections))
  const querySnapshotStok = await getDocs(collection(db, collectionsStock))
  const newStock = (productId: string) => {
    return querySnapshotStok.docs
      .filter((docS) => {
        const data = docS.data() as stockMouvementType

        return data.productId === productId
      })
      .reduce((total, stock) => {
        const data = stock.data() as stockMouvementType
        return total + (data.type === 'Ajout' ? data.quantity : -data.quantity)
      }, 0)
  }

  const table: productType[] = []
  querySnapshot.forEach((docs) => {
    const data = docs.data()
    table.push({
      ...data,
      id: docs.id,
      archived: data.archived === true,
      stock: Number(newStock(docs.id)) ? Number(newStock(docs.id)) : 0,
      created_at:
        data.created_at instanceof Timestamp
          ? data.created_at.toDate()
          : data.created_at,
      updated_at:
        data.update_at instanceof Timestamp
          ? data.update_at.toDate()
          : data.update_at,
    } as productType)
  })

  return table
}

const updateProduct = async (data: Partial<productType>) => {
  if (!data.id) {
    throw new ErrorServer('Identifiant manquant', 400)
  }
  const washingtonRef = doc(db, collections, data.id)
  if (data.archived === true) {
    const docSnap = await getDoc(washingtonRef)
    if (!docSnap.exists()) {
      throw new ErrorServer('Document inexistant', 400)
    }

    const stock = await getCurrentStock(data.id)
    if (stock !== 0) {
      throw new ErrorServer(
        'Un produit ne peut être archivé que lorsque son stock est à zéro.',
        400,
      )
    }
  }

  const { promotionalPrice, ...productData } = data
  const updateData =
    Object.hasOwn(data, 'promotionalPrice') && promotionalPrice === undefined
      ? { ...productData, promotionalPrice: deleteField() }
      : data
  return await updateDoc(washingtonRef, updateData)
}

const deleteProduct = async (docId: string) => {
  if (!docId) {
    throw new ErrorServer('Identifiant manquant', 400)
  }
  const docRef = doc(db, collections, docId)
  const docSnap = await getDoc(docRef)

  if (!docSnap.exists()) {
    throw new ErrorServer('Document inexistant', 400)
  }

  if (docSnap.data().archived !== true) {
    throw new ErrorServer(
      'Le produit doit être archivé avant sa suppression définitive.',
      400,
    )
  }

  const stock = await getCurrentStock(docId)
  if (stock !== 0) {
    throw new ErrorServer(
      'Un produit ne peut être supprimé que lorsque son stock est à zéro.',
      400,
    )
  }

  return await deleteDoc(docRef)
}

const getCurrentStock = async (productId: string) => {
  const querySnapshot = await getDocs(collection(db, collectionsStock))
  return querySnapshot.docs.reduce((total, stockDoc) => {
    const data = stockDoc.data() as stockMouvementType
    if (data.productId !== productId) return total
    return total + (data.type === 'Ajout' ? data.quantity : -data.quantity)
  }, 0)
}

export { allProduct, createProduct, deleteProduct, updateProduct }
