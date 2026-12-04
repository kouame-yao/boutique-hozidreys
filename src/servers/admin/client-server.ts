import {
  authMiddleware,
  urlAuthMiddleware,
} from '#/middlewares/auth-middleware'
import { validatorSchema } from '#/middlewares/validator'
import { allClients, setClientBanned } from '#/services/admin/client-service'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

const clientBanSchema = z.object({
  clientId: z.string().min(1),
  isBanned: z.boolean(),
})

export const allClientsFn = createServerFn({ method: 'GET' })
  .middleware([authMiddleware, urlAuthMiddleware])
  .handler(() => allClients())

export const setClientBannedFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware, urlAuthMiddleware])
  .validator((data: z.infer<typeof clientBanSchema>) =>
    validatorSchema(clientBanSchema, data),
  )
  .handler(async ({ data }) => {
    await setClientBanned(data.clientId, data.isBanned)
  })
