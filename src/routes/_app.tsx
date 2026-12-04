import Footer from '#/components/Footer'
import NavBar from '#/components/NavBar'
import { useAuth } from '#/hook/auth'
import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

export const Route = createFileRoute('/_app')({
  pendingComponent: () => (
    <div className="min-h-screen grid place-items-center">
      Chargement de votre session…
    </div>
  ),
  pendingMs: 5,
  pendingMinMs: 5,

  component: RouteComponent,
})

function RouteComponent() {
  const [openMenuMobile, setMenuMobile] = useState(false)
  const { user } = useAuth()


  return (
    <main className="relative">
      {openMenuMobile && (
        <MenuMobile
          hasAuthenticatedUser={Boolean(user)}
          setOpenMenuMobil={setMenuMobile}
        />
      )}
      <section className="inline-block m-6 md:mx-[167px] md:my-[29px] ">
        <NavBar setOpenMenuMobil={setMenuMobile} />
        <Outlet />
        <Footer />
      </section>
      <div className="text-xs flex text-center justify-center border-t border-gray-400 p-4">
        <p>© HOZI Beauté — Tous droits réservés.</p>
      </div>
    </main>
  )
}

const MenuMobile = ({
  hasAuthenticatedUser,
  setOpenMenuMobil,
}: {
  hasAuthenticatedUser: boolean
  setOpenMenuMobil: (value: boolean) => void
}) => {
  return (
    <div className="block md:hidden bg-white h-screen fixed w-screen z-10">
      <Link
        onClick={() => setOpenMenuMobil(false)}
        className="block p-4 border-b"
        to="/"
      >
        ACCUEIL
      </Link>

      <Link
        onClick={() => setOpenMenuMobil(false)}
        className="block p-4 border-b"
        to="/collection"
      >
        BOUTIQUE
      </Link>

      {hasAuthenticatedUser && (
        <Link
          onClick={() => setOpenMenuMobil(false)}
          className="block p-4 border-b"
          to="/orders"
        >
          COMMANDES
        </Link>
      )}

      <Link
        onClick={() => setOpenMenuMobil(false)}
        className="block p-4 border-b"
        to="/about"
      >
        À PROPOS
      </Link>

      <Link
        onClick={() => setOpenMenuMobil(false)}
        className="block p-4 border-b"
        to="/contact"
      >
        CONTACT
      </Link>
    </div>
  )
}
