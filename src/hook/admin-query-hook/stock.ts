import type { stockMouvementType } from '#/schema'
import {
  allStockFn,
  createStockFn,
} from '#/servers/admin/stock-server'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

const stockKey = ['stock-list'] as const
const productKey = ['product-list'] as const

export const useAddStock = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: stockMouvementType) =>
      await createStockFn({ data: data }),
    onSuccess: async () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: stockKey }),
        queryClient.invalidateQueries({ queryKey: productKey }),
      ]),
  })
}

export const useAllStock = () => {
  return useQuery({
    queryFn: allStockFn,
    queryKey: stockKey,
    refetchOnWindowFocus: false,
  })
}
