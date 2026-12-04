import type { productType } from '#/schema'
import {
  allProductFn,
  createProductFn,
  deleteProductFn,
  updateProductFn,
} from '#/servers/admin/product-server'
import { publicAllProductFn } from '#/servers/catalog-server'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

const productKey = ['product-list'] as const
const publicProductKey = ['public-product-list'] as const
const categorieKey = ['categorie-list'] as const
const publicCategorieKey = ['public-categorie-list'] as const

export const usePublicProd = () => {
  return useQuery({
    queryFn: publicAllProductFn,
    queryKey: publicProductKey,
    refetchOnWindowFocus: false,
  })
}

export const useAddProd = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: productType) =>
      await createProductFn({ data: data }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productKey }),
        queryClient.invalidateQueries({ queryKey: publicProductKey }),
        queryClient.invalidateQueries({ queryKey: categorieKey }),
        queryClient.invalidateQueries({ queryKey: publicCategorieKey }),
      ])
    },
  })
}

export const useAllAdminProd = () => {
  return useQuery({
    queryFn: allProductFn,
    queryKey: productKey,
    refetchOnWindowFocus: false,
  })
}

export const useAllProd = () => {
  return useQuery({
    queryFn: allProductFn,
    queryKey: productKey,
    refetchOnWindowFocus: false,
    select: (products) => products.filter((product) => !product.archived),
  })
}

export const useUpdateProd = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: Partial<productType>) =>
      await updateProductFn({ data: data }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productKey }),
        queryClient.invalidateQueries({ queryKey: publicProductKey }),
        queryClient.invalidateQueries({ queryKey: categorieKey }),
        queryClient.invalidateQueries({ queryKey: publicCategorieKey }),
      ])
    },
  })
}

export const useDeleteProd = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: string) => await deleteProductFn({ data: data }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productKey }),
        queryClient.invalidateQueries({ queryKey: publicProductKey }),
        queryClient.invalidateQueries({ queryKey: categorieKey }),
        queryClient.invalidateQueries({ queryKey: publicCategorieKey }),
      ])
    },
  })
}
