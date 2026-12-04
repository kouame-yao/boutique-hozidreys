import {
  connectedUserFn,
  createUserFn,
  getUserFn,
  logOutFn,
  type UserType,
  type UserProfileType,
  updateUserProfileFn,
} from '#/servers/login'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export const currentUserQueryKey = ['currentUser'] as const

export const useCreateUser = () => {
  return useMutation({
    mutationFn: async (data: UserType) => createUserFn({ data }),
  })
}
export const useConnectedUser = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: Omit<UserType, 'name'>) =>
      connectedUserFn({ data }),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: currentUserQueryKey }),
  })
}

export const useLogoutUser = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => logOutFn(),
    onSuccess: () => {
      queryClient.setQueryData(currentUserQueryKey, null)
    },
  })
}

export const useUpdateUserProfile = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: UserProfileType) => updateUserProfileFn({ data }),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: currentUserQueryKey }),
  })
}

export const useCurrentUser = () => {
  return useQuery({
    queryFn: getUserFn,
    queryKey: currentUserQueryKey,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    retry: (failureCount, error) => {
      if (
        error instanceof Error &&
        error.message.toLowerCase().includes('unauthorized')
      ) {
        return false
      }

      return failureCount < 1
    },
    retryDelay: 300,
  })
}
