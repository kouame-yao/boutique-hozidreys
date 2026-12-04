import { db } from '#/config/firebase'
import { ErrorServer } from '#/middlewares/validator'
import type { UserCurrentType } from '#/schema'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  Timestamp,
  updateDoc,
} from 'firebase/firestore'

const userCollection = 'User' as const

const toDate = (value: unknown): Date | undefined => {
  if (value instanceof Timestamp) return value.toDate()
  if (value instanceof Date) return value
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? undefined : date
  }
  return undefined
}

const allClients = async (): Promise<UserCurrentType[]> => {
  const snapshot = await getDocs(collection(db, userCollection))

  return snapshot.docs.flatMap((userDoc) => {
    const data = userDoc.data()
    if (data.role !== 'USER') return []

    return [
      {
        id: userDoc.id,
        name: typeof data.name === 'string' ? data.name : 'Client',
        email: typeof data.email === 'string' ? data.email : null,
        role: 'USER',
        isBanned: data.isBanned === true,
        tel: typeof data.tel === 'string' ? data.tel : undefined,
        adresseLivraison:
          typeof data.adresseLivraison === 'string'
            ? data.adresseLivraison
            : undefined,
        created_At: toDate(data.created_At),
        update_At: toDate(data.update_At),
      },
    ]
  })
}

const setClientBanned = async (clientId: string, isBanned: boolean) => {
  if (!clientId.trim()) {
    throw new ErrorServer('Identifiant client manquant', 400)
  }

  const clientRef = doc(db, userCollection, clientId)
  const clientSnapshot = await getDoc(clientRef)
  if (!clientSnapshot.exists()) {
    throw new ErrorServer('Client introuvable', 404)
  }
  if (clientSnapshot.data().role !== 'USER') {
    throw new ErrorServer('Seuls les comptes clients peuvent être bannis', 403)
  }

  await updateDoc(clientRef, {
    isBanned,
    update_At: new Date(),
  })
}

export { allClients, setClientBanned }
