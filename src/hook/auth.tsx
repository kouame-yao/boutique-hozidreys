import type { UserCurrentType } from '#/schema'
import { useQueryClient } from '@tanstack/react-query'
import { currentUserQueryKey, useCurrentUser } from './login'

export const useAuth = () => {
  const queryClient = useQueryClient()
  const currentUserQuery = useCurrentUser()

  const setUser = (user: UserCurrentType | null) => {
    queryClient.setQueryData(currentUserQueryKey, user)
  }

  return {
    setUser,
    isloading: currentUserQuery.isPending,
    user: currentUserQuery.data ?? null,
  }
}
