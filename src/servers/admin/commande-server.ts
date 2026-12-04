import {
  authMiddleware,
  urlAuthMiddleware,
} from '#/middlewares/auth-middleware'
import { validatorSchema } from '#/middlewares/validator'
import type { commandeType } from '#/schema'
import { commandeSchema } from '#/schema'
import {
  allOrder,
  createOrder,
  deleteOrder,
  updateOrder,
} from '#/services/admin/commande-service'
import { Logger } from '#/utils/initialiseLogger'
import { createServerFn } from '@tanstack/react-start'

const createOrderFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator((data: commandeType) => validatorSchema(commandeSchema, data))
  .handler(async ({ data, context }) => {
    try {
      const addDoc = await createOrder({ author: context.session, ...data })
      Logger.info(addDoc.id)
    } catch (error) {
      console.log(`Erreur detecter : ${error}`)
      throw error
    }
  })

const allOrderFn = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async () => {
    try {
      const categorie = await allOrder()
      return categorie
    } catch (error) {
      console.log(error)
      throw error
    }
  })

const updateOrderFn = createServerFn({ method: 'POST' })
  .middleware([urlAuthMiddleware])
  .validator((data: Partial<commandeType>) =>
    validatorSchema(commandeSchema.partial(), data),
  )
  .handler(async ({ data }) => {
    try {
      const editDoc = await updateOrder(data)
      console.log(editDoc)
    } catch (error) {
      console.log(`Erreur detecter : ${error}`)
      throw error
    }
  })

const deleteOrdertFn = createServerFn({ method: 'POST' })
  .middleware([urlAuthMiddleware])
  .validator((data: string) => data)
  .handler(async ({ data }) => {
    try {
      const editDoc = await deleteOrder(data)
      console.log(editDoc)
    } catch (error) {
      console.log(`Erreur detecter : ${error}`)
      throw error
    }
  })

export { allOrderFn, createOrderFn, deleteOrdertFn, updateOrderFn }
