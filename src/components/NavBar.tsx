import logo from '#/asset/hozidreys-cosmetique.svg'
import { useAuth } from '#/hook/auth'
import { useStoreCart } from '#/store/productStore'
import { Link, useNavigate } from '@tanstack/react-router'
import { UserCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import MenuIcon from './icons/MenuIcon'
import ProfilIcon from './icons/ProfilIcon'
import SearchIcon from './icons/SearchIcon'
import ShoopingIcon from './icons/ShoopingIcon'
export default function NavBar({
  setOpenMenuMobil,
}: {
  setOpenMenuMobil: (value: boolean) => void
}) {
  const { cart } = useStoreCart()
  const navigate = useNavigate()
  const [showOpen, setShowOpen] = useState(false)
  useEffect(() => {
    const closeModalProfil = (event: MouseEvent) => {
      if (!showOpen) return
      const div = document.getElementById('modal-profil')
      if (!div || !div.contains(event.target as Node)) {
        setShowOpen(false)
      }
    }
    document.addEventListener('click', closeModalProfil)
    return () => {
      document.removeEventListener('click', closeModalProfil)
    }
  }, [showOpen])

  const { user, isloading } = useAuth()

  const handleSearchClick = async () => {
    await navigate({ to: '/collection' })
    requestAnimationFrame(() => {
      const searchInput = document.getElementById('collection-search')
      searchInput?.focus()
      searchInput?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }

  if (isloading) {
    return (
      <div className="fixed inset-0 z-10 flex h-screen w-screen items-center justify-center bg-white text-center">
        <div>Chargement...</div>
      </div>
    )
  }
  const isMobile = () => window.matchMedia('(max-width:767px)').matches

  return (
    <nav className="mb-[60px] ">
      <section className="flex items-center justify-between mb-4">
        <Link
          to="/"
          aria-label="Retour à l’accueil"
          className="shrink-0 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a87968]"
        >
          <img src={logo} alt="Hozidreys Cosmétique" width={180} height={50} />
        </Link>
        <div className="md:flex items-center gap-x-[22px]  hidden ">
          <Link to="/" activeProps={{ className: 'underline' }}>
            ACCUEIL
          </Link>
          <Link to="/collection" activeProps={{ className: 'underline' }}>
            BOUTIQUE
          </Link>
          <Link to="/about" activeProps={{ className: 'underline' }}>
            À PROPOS
          </Link>
          <Link to="/contact" activeProps={{ className: 'underline' }}>
            CONTACT
          </Link>
        </div>
        <div className="flex items-center gap-8  ">
          <div className="flex items-center gap-4">
            <button
              className="cursor-pointer"
              onClick={handleSearchClick}
              type="button"
              aria-label="Rechercher dans la boutique"
            >
              <SearchIcon />
            </button>
            <button
              className="cursor-pointer"
              onClick={() => {
                if (!user) navigate({ to: '/login' })
                if (user) navigate({ to: '/profil' })
              }}
              type="button"
            >
              {user ? <UserCheck /> : <ProfilIcon />}
            </button>

            <div className="relative">
              <Link to="/cart">
                <ShoopingIcon />
              </Link>
              {cart.length > 0 && (
                <div className="w-4 h-4 bg-black rounded-full absolute -bottom-2 -right-2 text-white flex justify-center items-center md:text-[13px] ">
                  {cart.reduce((count, item) => count + item.quantity, 0)}
                </div>
              )}
            </div>
          </div>
          <div onClick={() => setOpenMenuMobil(true)} className="md:hidden">
            <MenuIcon />
          </div>
        </div>
      </section>
      <div className="border-t border-[#ADADAD] relative "></div>
    </nav>
  )
}
