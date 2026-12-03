import type { commandeType } from '#/schema'
import {
  allOrderFn,
  createOrderFn,
  deleteOrdertFn,
  updateOrderFn,
} from '#/servers/admin/commande-server'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

const commandeKey = ['commande-list'] as const

export const useAddCommande = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: commandeType) =>
      await createOrderFn({ data: data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: commandeKey })
    },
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: commandeKey })
    },
  })
}

export const useDeleteCommande = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: string) => await deleteOrdertFn({ data: data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: commandeKey })
    },
  })
}
