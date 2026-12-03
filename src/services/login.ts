import { auth, db } from '#/config/firebase'
import type { UserCurrentType } from '#/schema'
import { setSessionCookie } from '#/utils/sessions'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'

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

export { connectedUser, createUser, getCurrentUser }
