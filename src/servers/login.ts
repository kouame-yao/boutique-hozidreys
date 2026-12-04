import { authMiddleware } from '#/middlewares/auth-middleware'
import { validatorSchema } from '#/middlewares/validator'
import type { UserCurrentType } from '#/schema'
import {
  connectedUser,
  createUser,
  getCurrentUser,
  saveMissingDeliveryDetails,
  updateUserProfile,
} from '#/services/login'
import { clearSessionCookie, readSessionToken } from '#/utils/sessions'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

export const UserSchema = z.object({
  name: z.string().min(3).max(255),
  email: z.email(),
  password: z.string().min(6),
})
export const UserSchemaConnect = z.object({
  email: z.email(),
  password: z.string().min(6),
})
export type UserType = z.infer<typeof UserSchema>

const UserProfileSchema = z.object({
  name: z.string().trim().min(3).max(255),
  email: z.email(),
  tel: z.string().trim().max(32),
  adresseLivraison: z.string().trim().max(500),
})
export type UserProfileType = z.infer<typeof UserProfileSchema>

const createUserFn = createServerFn()
  .validator((data: UserType) => validatorSchema(UserSchema, data))
  .handler(async ({ data }) => {
    try {
      const user = await createUser(data.name, data.email, data.password)
      console.log(user)
    } catch (error: any) {
      console.log(error)
      throw error
    }
  })

const connectedUserFn = createServerFn()
  .validator((data: Omit<UserType, 'name'>) =>
    validatorSchema(UserSchemaConnect, data),
  )
  .handler(async ({ data }) => {
    try {
      await connectedUser(data.email, data.password)
    } catch (error: any) {
      console.log(error)
      throw error
    }
  })

const getUserFn = createServerFn()
  .handler(async () => {
    const session = readSessionToken()
    if (!session) return null
    const user = (await getCurrentUser(session)) as UserCurrentType | null
    if (user?.isBanned) {
      clearSessionCookie()
      return null
    }
    return user ?? null
  })

const saveMissingDeliveryDetailsFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator((data: { tel: string; adresseLivraison: string }) =>
    validatorSchema(
      z.object({
        tel: z.string().trim().min(8),
        adresseLivraison: z.string().trim().min(5),
      }),
      data,
    ),
  )
  .handler(async ({ data, context }) => {
    if (!context.session) throw new Error('Unauthorized')
    return saveMissingDeliveryDetails(context.session, data)
  })

const updateUserProfileFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator((data: UserProfileType) =>
    validatorSchema(UserProfileSchema, data),
  )
  .handler(async ({ data, context }) => {
    if (!context.session) throw new Error('Unauthorized')
    await updateUserProfile(context.session, data)
  })

const logOutFn = createServerFn().handler(async () => {
  return clearSessionCookie()
})

export {
  connectedUserFn,
  createUserFn,
  getUserFn,
  logOutFn,
  saveMissingDeliveryDetailsFn,
  updateUserProfileFn,
}
