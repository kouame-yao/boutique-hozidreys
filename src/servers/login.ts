import { authMiddleware } from '#/middlewares/auth-middleware'
import { validatorSchema } from '#/middlewares/validator'
import type { UserCurrentType } from '#/schema'
import { connectedUser, createUser, getCurrentUser } from '#/services/login'
import { clearSessionCookie } from '#/utils/sessions'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

export const UserSchema = z.object({
  name: z.string(),
  email: z.email(),
  password: z.string().min(6),
})
export const UserSchemaConnect = z.object({
  email: z.email(),
  password: z.string().min(6),
})
export type UserType = z.infer<typeof UserSchema>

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
      const user = await connectedUser(data.email, data.password)
    } catch (error: any) {
      console.log(error)
      throw error
    }
  })

const getUserFn = createServerFn()
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    if (!context.session) return null
    const user = await getCurrentUser(context.session)
    return user ?? null
  })

const logOutFn = createServerFn().handler(async () => {
  return clearSessionCookie()
})

export { connectedUserFn, createUserFn, getUserFn, logOutFn }
