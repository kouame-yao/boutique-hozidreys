import { allCategorie } from '#/services/admin/categorie-service'
import { allProduct } from '#/services/admin/product-service'
import { createServerFn } from '@tanstack/react-start'

export const publicAllProductFn = createServerFn({ method: 'GET' }).handler(
  async () => (await allProduct()).filter((product) => !product.archived),
)

export const publicAllCategorieFn = createServerFn({ method: 'GET' }).handler(
  async () => await allCategorie(),
)
