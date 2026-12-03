import { createFileRoute, Outlet, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'

export const Route = createFileRoute('/_admin')({
  validateSearch: (search: Record<string, unknown>) => ({
    admin: typeof search.admin === 'string' ? search.admin : '',
  }),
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
