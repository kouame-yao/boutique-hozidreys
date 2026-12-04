import type { commandeType } from '#/schema'
import {
  allOrderFn,
  createOrderFn,
  deleteOrdertFn,
  updateOrderFn,
} from '#/servers/admin/commande-server'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

const commandeKey = ['commande-list'] as const
const productKey = ['product-list'] as const
const stockKey = ['stock-list'] as const

export const useAddCommande = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: commandeType) =>
      await createOrderFn({ data: data }),
    onSuccess: async () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: commandeKey }),
        queryClient.invalidateQueries({ queryKey: productKey }),
        queryClient.invalidateQueries({ queryKey: stockKey }),
      ]),
  })
}

export const useAllCommande = () => {
  return useQuery({
    queryFn: allOrderFn,
    queryKey: commandeKey,
    refetchOnWindowFocus: false,
  })
}

export const useUpdateCommande = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: Partial<commandeType>) =>
      await updateOrderFn({ data: data }),
    onSuccess: async () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: commandeKey }),
        queryClient.invalidateQueries({ queryKey: productKey }),
        queryClient.invalidateQueries({ queryKey: stockKey }),
      ]),
  })
}

export const useDeleteCommande = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: string) => await deleteOrdertFn({ data: data }),
    onSuccess: async () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: commandeKey }),
        queryClient.invalidateQueries({ queryKey: productKey }),
        queryClient.invalidateQueries({ queryKey: stockKey }),
      ]),
  })
}
