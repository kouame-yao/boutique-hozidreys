import {
  allClientsFn,
  setClientBannedFn,
} from '#/servers/admin/client-server'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

const clientsKey = ['admin-client-list'] as const

export const useAdminClients = () =>
  useQuery({
    queryKey: clientsKey,
    queryFn: allClientsFn,
    refetchOnWindowFocus: false,
  })

export const useSetClientBanned = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: { clientId: string; isBanned: boolean }) =>
      setClientBannedFn({ data }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: clientsKey }),
  })
}
