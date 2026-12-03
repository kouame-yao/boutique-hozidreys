import { useAuth } from '#/hook/auth'
import { useLogoutUser } from '#/hook/login'
import { createFileRoute, useNavigate } from '@tanstack/react-router'

import { useState } from 'react'
import { toast } from 'sonner'

export const Route = createFileRoute('/_app/profil')({
  component: RouteComponent,
})

function RouteComponent() {
  const navigate = useNavigate()
  const [showPasswordCard, setShowPasswordCard] = useState(false)
  const signOut = useLogoutUser()
  const { setUser, user } = useAuth()

  const handleSignOut = async () => {
    try {
      signOut.mutate(undefined, {
        onSuccess: () => {
          setUser(null)
          navigate({ to: '/login' })
        },
      })
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'La déconnexion a échoué.',
      )
    }
  }

  return (
    <main className="mx-auto max-w-5xl py-8 md:py-12">
      <header className="mb-8">
        <p className="text-sm uppercase tracking-[0.2em] text-[#a87968]">
          Mon espace
        </p>
        <h1 className="prata mt-2 text-3xl text-[#302724] md:text-4xl">
          Mon profil
        </h1>
        <p className="mt-2 text-[#71655e]">
          Consultez vos informations personnelles et les détails de votre
          compte.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-[280px_1fr]">
        <aside className="h-fit rounded-2xl border border-[#eee8e2] bg-white p-6">
          <div className="flex items-center gap-4">
            <div className="flex size-14 items-center justify-center rounded-full bg-[#f7f0eb] prata text-2xl text-[#a87968]">
              H
            </div>
            <div>
              <p className="font-semibold text-[#302724]">Mon compte</p>
              <p className="mt-1 text-sm text-[#8d817a]">Espace client</p>
            </div>
          </div>

          <nav aria-label="Navigation du compte" className="mt-7 grid gap-2">
            <button
              type="button"
              aria-current={!showPasswordCard ? 'page' : undefined}
              onClick={() => setShowPasswordCard(false)}
              className={`rounded-xl px-4 py-3 text-left text-sm transition hover:bg-[#faf8f6] ${
                !showPasswordCard
                  ? 'bg-[#faf8f6] font-medium text-[#302724]'
                  : 'text-[#71655e]'
              }`}
            >
              Informations personnelles
            </button>
            <a
              href="/orders"
              className="rounded-xl px-4 py-3 text-sm text-[#71655e] transition hover:bg-[#faf8f6]"
            >
              Mes commandes
            </a>
            <button
              type="button"
              aria-current={showPasswordCard ? 'page' : undefined}
              aria-expanded={showPasswordCard}
              aria-controls="password-card"
              onClick={() => setShowPasswordCard(true)}
              className={`rounded-xl px-4 py-3 text-left text-sm transition hover:bg-[#faf8f6] ${
                showPasswordCard
                  ? 'bg-[#faf8f6] font-medium text-[#302724]'
                  : 'text-[#71655e]'
              }`}
            >
              Modifier mon mot de passe
            </button>
            {user?.role === 'ADMIN' && (
              <button
                type="button"
                onClick={() =>
                  navigate({ to: '/pannel', search: { admin: '' } })
                }
                className="rounded-xl px-4 py-3 text-left text-sm text-[#71655e] transition hover:bg-[#faf8f6]"
              >
                Panneau d’administration
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="rounded-xl px-4 py-3 text-left text-sm text-red-700 transition hover:bg-red-50"
            >
              Se déconnecter
            </button>
          </nav>
        </aside>

        <div>
          {showPasswordCard ? (
            <section
              id="password-card"
              className="rounded-2xl border border-[#eee8e2] bg-white p-6 md:p-8"
            >
              <div className="border-b border-[#f3efeb] pb-5">
                <h2 className="text-xl font-semibold text-[#302724]">
                  Sécurité du compte
                </h2>
                <p className="mt-1 text-sm text-[#8d817a]">
                  Choisissez un nouveau mot de passe pour votre compte.
                </p>
              </div>

              <div className="mt-5 grid max-w-2xl gap-5">
                <label className="grid gap-2 text-sm font-medium text-[#625650]">
                  Mot de passe actuel
                  <input
                    type="password"
                    autoComplete="current-password"
                    placeholder="Saisissez votre mot de passe actuel"
                    className="h-12 rounded-lg border border-[#d8d1cc] px-4 outline-none transition focus:border-[#a87968]"
                  />
                </label>
                <label className="grid gap-2 text-sm font-medium text-[#625650]">
                  Nouveau mot de passe
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    placeholder="6 caractères minimum"
                    className="h-12 rounded-lg border border-[#d8d1cc] px-4 outline-none transition focus:border-[#a87968]"
                  />
                </label>
                <label className="grid gap-2 text-sm font-medium text-[#625650]">
                  Confirmer le nouveau mot de passe
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    placeholder="Saisissez à nouveau le nouveau mot de passe"
                    className="h-12 rounded-lg border border-[#d8d1cc] px-4 outline-none transition focus:border-[#a87968]"
                  />
                </label>
                <button
                  type="button"
                  className="min-h-12 w-fit bg-black px-6 text-sm font-medium text-white transition hover:bg-[#302724]"
                >
                  Enregistrer le nouveau mot de passe
                </button>
              </div>
            </section>
          ) : (
            <section className="rounded-2xl border border-[#eee8e2] bg-white p-6 md:p-8">
              <div className="flex flex-col justify-between gap-4 border-b border-[#f3efeb] pb-5 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-xl font-semibold text-[#302724]">
                    Informations personnelles
                  </h2>
                  <p className="mt-1 text-sm text-[#8d817a]">
                    Les informations de votre compte client.
                  </p>
                </div>
                <button
                  type="button"
                  className="min-h-11 border border-[#c8c0bb] px-4 text-sm text-[#625650] transition hover:bg-[#faf8f6]"
                >
                  Modifier le profil
                </button>
              </div>

              <dl className="divide-y divide-[#f3efeb]">
                <div className="grid gap-1 py-5 sm:grid-cols-[180px_1fr] sm:gap-4">
                  <dt className="text-sm text-[#8d817a]">Nom complet</dt>
                  <dd className="font-medium text-[#302724]">À renseigner</dd>
                </div>
                <div className="grid gap-1 py-5 sm:grid-cols-[180px_1fr] sm:gap-4">
                  <dt className="text-sm text-[#8d817a]">Adresse e-mail</dt>
                  <dd className="font-medium text-[#302724]">À renseigner</dd>
                </div>
                <div className="grid gap-1 py-5 sm:grid-cols-[180px_1fr] sm:gap-4">
                  <dt className="text-sm text-[#8d817a]">Téléphone</dt>
                  <dd className="font-medium text-[#302724]">Non renseigné</dd>
                </div>
                <div className="grid gap-1 py-5 sm:grid-cols-[180px_1fr] sm:gap-4">
                  <dt className="text-sm text-[#8d817a]">
                    Adresse de livraison
                  </dt>
                  <dd className="font-medium text-[#302724]">Non renseignée</dd>
                </div>
              </dl>
            </section>
          )}
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          className="min-h-11 border border-red-200 px-5 text-sm font-medium text-red-700 transition hover:bg-red-50"
        >
          Supprimer le compte
        </button>
      </div>
    </main>
  )
}
