import { authMiddleware } from '#/middlewares/auth-middleware'
import { validatorSchema } from '#/middlewares/validator'
import { getCurrentUser } from '#/services/login'
import { generateJwt, verifyJwt } from '#/utils/jwt.server'
import { createServerFn } from '@tanstack/react-start'
import jwt from 'jsonwebtoken'
import { z } from 'zod'

export const generateAdminTokenFn = createServerFn()
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    if (!context.session) throw new Error('Unauthorized')

    const user = await getCurrentUser(context.session)
    if (user.role !== 'ADMIN') throw new Error('Forbidden')

    return generateJwt(user.id)
  })

export const verifyAdminTokenFn = createServerFn()
  .validator((token: string) =>
    validatorSchema(z.object({ token: z.string().min(1) }), { token }).token,
  )
  .handler(async ({ data }) => {
    try {
      const payload = verifyJwt(data)
      if (typeof payload === 'string' || typeof payload.sub !== 'string') {
        return false
      }

      const user = await getCurrentUser(payload.sub)
      return user.role === 'ADMIN'
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) return false
      throw error
    }
  })
