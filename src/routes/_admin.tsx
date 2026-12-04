import { verifyAdminTokenFn } from '#/servers/admin-token'
import {
  createFileRoute,
  Outlet,
  redirect,
  useNavigate,
} from '@tanstack/react-router'
import { useEffect } from 'react'

export const Route = createFileRoute('/_admin')({
  validateSearch: (search: Record<string, unknown>) => ({
    admin: typeof search.admin === 'string' ? search.admin : '',
  }),
  beforeLoad: async ({ search }) => {
    if (
      !search.admin ||
      !(await verifyAdminTokenFn({ data: search.admin }))
    ) {
      throw redirect({ to: '/' })
    }
  },
  component: RouteComponent,
})

function RouteComponent() {
  const { admin } = Route.useSearch()
  const navigate = useNavigate()

  useEffect(() => {
    if (!admin) void navigate({ to: '/' })
  }, [admin, navigate])
  if (!admin) {
    return <>chargement...</>
  }
  return (
    <div>
      <Outlet />
    </div>
  )
}
