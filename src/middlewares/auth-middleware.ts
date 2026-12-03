import { readSessionToken } from '#/utils/sessions'
import { createMiddleware } from '@tanstack/react-start'

export const authMiddleware = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    const token = readSessionToken()
    const session = token
    if (!session) throw new Error('Unauthorized')
    return next({ context: { session } })
  },
)
