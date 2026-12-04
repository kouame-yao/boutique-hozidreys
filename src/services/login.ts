import { auth, db } from '#/config/firebase'
import type { UserCurrentType } from '#/schema'
import { setSessionCookie } from '#/utils/sessions'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth'
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'

const collectionUser = 'User'

const addUser = async (data: UserCurrentType) => {
  await setDoc(doc(db, collectionUser, data.id), data)
}

const createUser = async (name: string, email: string, password: string) => {
  const user = await createUserWithEmailAndPassword(auth, email, password)
  await addUser({
    id: user.user.uid,
    name: user.user.displayName ?? name,
    email: user.user.email,
    role: 'USER',
    created_At: new Date(),
  })
  return user
}

const connectedUser = async (email: string, password: string) => {
  const user = await signInWithEmailAndPassword(auth, email, password)
  setSessionCookie(user.user.uid)
  return user
}

const getCurrentUser = async (userId: string) => {
  const docRef = doc(db, 'User', userId)
  const docSnap = await getDoc(docRef)

  if (!docSnap.exists()) {
    throw new Error('No such document!')
  }

  return JSON.parse(JSON.stringify(docSnap.data()))
}

const saveMissingDeliveryDetails = async (
  userId: string,
  deliveryDetails: { tel: string; adresseLivraison: string },
) => {
  const userRef = doc(db, collectionUser, userId)
  const userSnap = await getDoc(userRef)

  if (!userSnap.exists()) {
    throw new Error('No such document!')
  }

  const userData = userSnap.data()
  const updates: { tel?: string; adresseLivraison?: string; update_At?: Date } =
    {}

  if (typeof userData.tel !== 'string' || !userData.tel.trim()) {
    updates.tel = deliveryDetails.tel
  }
  if (
    typeof userData.adresseLivraison !== 'string' ||
    !userData.adresseLivraison.trim()
  ) {
    updates.adresseLivraison = deliveryDetails.adresseLivraison
  }

  if (Object.keys(updates).length === 0) return false

  updates.update_At = new Date()
  await updateDoc(userRef, updates)
  return true
}

const updateUserProfile = async (
  userId: string,
  profile: {
    name: string
    email: string
    tel: string
    adresseLivraison: string
  },
) => {
  const userRef = doc(db, collectionUser, userId)
  await updateDoc(userRef, {
    ...profile,
    update_At: new Date(),
  })
}

export {
  connectedUser,
  createUser,
  getCurrentUser,
  saveMissingDeliveryDetails,
  updateUserProfile,
}
