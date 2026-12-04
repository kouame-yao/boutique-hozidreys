import { auth } from '#/config/firebase'
import { useAuth } from '#/hook/auth'
import { useLogoutUser, useUpdateUserProfile } from '#/hook/login'
import { generateAdminTokenFn } from '#/servers/admin-token'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updateEmail,
  updatePassword,
} from 'firebase/auth'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { toast } from 'sonner'

type ProfileFields = {
  name: string
  email: string
  tel: string
  adresseLivraison: string
  currentPassword: string
}

type PasswordFields = {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export const Route = createFileRoute('/_app/profil')({
  component: RouteComponent,
})

function RouteComponent() {
  const navigate = useNavigate()
  const [showPasswordCard, setShowPasswordCard] = useState(false)
  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [isSavingPassword, setIsSavingPassword] = useState(false)
  const [profileFields, setProfileFields] = useState<ProfileFields>({
    name: '',
    email: '',
    tel: '',
    adresseLivraison: '',
    currentPassword: '',
  })
  const [passwordFields, setPasswordFields] = useState<PasswordFields>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const signOut = useLogoutUser()
  const updateUserProfile = useUpdateUserProfile()
  const { setUser, user } = useAuth()

  useEffect(() => {
    if (!user) return
    setProfileFields({
      name: user.name ?? '',
      email: user.email ?? '',
      tel: user.tel ?? '',
      adresseLivraison: user.adresseLivraison ?? '',
      currentPassword: '',
    })
  }, [user])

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
  const handleAdminPanel = async () => {
    try {
      const token = await generateAdminTokenFn()
      await navigate({ to: '/pannel', search: { admin: token } })
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Impossible d’ouvrir le panneau d’administration.',
      )
    }
  }

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) {
      toast.error('Connectez-vous pour modifier votre profil.')
      return
    }

    const updatedEmail = profileFields.email.trim()
    const currentAuthUser = auth.currentUser
    const previousEmail = currentAuthUser?.email ?? user.email
    const emailChanged =
      updatedEmail.toLowerCase() !== (previousEmail ?? '').toLowerCase()
    let authEmailChanged = false

    setIsSavingProfile(true)
    try {
      if (emailChanged) {
        if (!currentAuthUser?.email) {
          throw new Error(
            'Reconnectez-vous pour modifier votre adresse e-mail.',
          )
        }
        if (!profileFields.currentPassword) {
          throw new Error(
            'Saisissez votre mot de passe actuel pour confirmer le changement d’e-mail.',
          )
        }

        const credential = EmailAuthProvider.credential(
          currentAuthUser.email,
          profileFields.currentPassword,
        )
        await reauthenticateWithCredential(currentAuthUser, credential)
        await updateEmail(currentAuthUser, updatedEmail)
        authEmailChanged = true
      }

      await updateUserProfile.mutateAsync({
        name: profileFields.name.trim(),
        email: updatedEmail,
        tel: profileFields.tel.trim(),
        adresseLivraison: profileFields.adresseLivraison.trim(),
      })

      setIsEditingProfile(false)
      setProfileFields((current) => ({ ...current, currentPassword: '' }))
      toast.success('Votre profil a été mis à jour.')
    } catch (error) {
      if (authEmailChanged && currentAuthUser && previousEmail) {
        try {
          await updateEmail(currentAuthUser, previousEmail)
        } catch (rollbackError) {
          console.error(
            'Impossible de restaurer l’adresse e-mail après échec de mise à jour du profil.',
            rollbackError,
          )
          toast.error(
            'La mise à jour du profil a échoué et l’adresse de connexion doit être vérifiée.',
            {
              description:
                'Reconnectez-vous avec votre nouvelle adresse e-mail, puis réessayez.',
            },
          )
          return
        }
      }

      toast.error('Impossible de mettre à jour le profil.', {
        description: getAccountErrorMessage(error),
      })
    } finally {
      setIsSavingProfile(false)
      setProfileFields((current) => ({ ...current, currentPassword: '' }))
    }
  }

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (passwordFields.newPassword !== passwordFields.confirmPassword) {
      toast.error('Les nouveaux mots de passe ne correspondent pas.')
      return
    }
    if (passwordFields.newPassword.length < 6) {
      toast.error('Le nouveau mot de passe doit contenir au moins 6 caractères.')
      return
    }

    const currentAuthUser = auth.currentUser
    if (!currentAuthUser?.email) {
      toast.error('Reconnectez-vous pour modifier votre mot de passe.')
      return
    }

    setIsSavingPassword(true)
    try {
      const credential = EmailAuthProvider.credential(
        currentAuthUser.email,
        passwordFields.currentPassword,
      )
      await reauthenticateWithCredential(currentAuthUser, credential)
      await updatePassword(currentAuthUser, passwordFields.newPassword)
      setPasswordFields({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      })
      toast.success('Votre mot de passe a été modifié.')
    } catch (error) {
      toast.error('Impossible de modifier le mot de passe.', {
        description: getAccountErrorMessage(error),
      })
    } finally {
      setIsSavingPassword(false)
      setPasswordFields((current) => ({ ...current, currentPassword: '' }))
    }
  }

  const setProfileField = (field: keyof ProfileFields, value: string) => {
    setProfileFields((current) => ({ ...current, [field]: value }))
  }

  const setPasswordField = (field: keyof PasswordFields, value: string) => {
    setPasswordFields((current) => ({ ...current, [field]: value }))
  }

  const currentEmail = auth.currentUser?.email ?? user?.email ?? ''
  const emailRequiresReauth =
    profileFields.email.trim().toLowerCase() !== currentEmail.toLowerCase()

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
              {user?.name.trim().charAt(0).toUpperCase() || 'H'}
            </div>
            <div>
              <p className="font-semibold text-[#302724]">
                {user?.name || 'Mon compte'}
              </p>
              <p className="mt-1 text-sm text-[#8d817a]">
                {user?.role === 'ADMIN' ? 'Administrateur' : 'Espace client'}
              </p>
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
                onClick={() => void handleAdminPanel()}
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

              <form
                onSubmit={handlePasswordSubmit}
                className="mt-5 grid max-w-2xl gap-5"
              >
                <label className="grid gap-2 text-sm font-medium text-[#625650]">
                  Mot de passe actuel
                  <input
                    value={passwordFields.currentPassword}
                    onChange={(event) =>
                      setPasswordField('currentPassword', event.target.value)
                    }
                    type="password"
                    autoComplete="current-password"
                    placeholder="Saisissez votre mot de passe actuel"
                    required
                    className="h-12 rounded-lg border border-[#d8d1cc] px-4 outline-none transition focus:border-[#a87968]"
                  />
                </label>
                <label className="grid gap-2 text-sm font-medium text-[#625650]">
                  Nouveau mot de passe
                  <input
                    value={passwordFields.newPassword}
                    onChange={(event) =>
                      setPasswordField('newPassword', event.target.value)
                    }
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    required
                    placeholder="6 caractères minimum"
                    className="h-12 rounded-lg border border-[#d8d1cc] px-4 outline-none transition focus:border-[#a87968]"
                  />
                </label>
                <label className="grid gap-2 text-sm font-medium text-[#625650]">
                  Confirmer le nouveau mot de passe
                  <input
                    value={passwordFields.confirmPassword}
                    onChange={(event) =>
                      setPasswordField('confirmPassword', event.target.value)
                    }
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    required
                    placeholder="Saisissez à nouveau le nouveau mot de passe"
                    className="h-12 rounded-lg border border-[#d8d1cc] px-4 outline-none transition focus:border-[#a87968]"
                  />
                </label>
                <button
                  type="submit"
                  disabled={isSavingPassword}
                  className="min-h-12 w-fit bg-[#302724] px-6 text-sm font-medium text-white transition hover:bg-[#51413a] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSavingPassword
                    ? 'Enregistrement…'
                    : 'Enregistrer le nouveau mot de passe'}
                </button>
              </form>
            </section>
          ) : (
            isEditingProfile ? (
              <form
                onSubmit={handleProfileSubmit}
                className="rounded-2xl border border-[#eee8e2] bg-white p-6 md:p-8"
              >
                <div className="border-b border-[#f3efeb] pb-5">
                  <h2 className="text-xl font-semibold text-[#302724]">
                    Modifier mes informations
                  </h2>
                  <p className="mt-1 text-sm text-[#8d817a]">
                    Modifiez les coordonnées enregistrées sur votre compte.
                  </p>
                </div>

                <div className="mt-5 grid max-w-2xl gap-5">
                  <label className="grid gap-2 text-sm font-medium text-[#625650]">
                    Nom complet
                    <input
                      value={profileFields.name}
                      onChange={(event) =>
                        setProfileField('name', event.target.value)
                      }
                      type="text"
                      autoComplete="name"
                      minLength={3}
                      maxLength={255}
                      required
                      className="h-12 rounded-lg border border-[#d8d1cc] px-4 outline-none transition focus:border-[#a87968]"
                    />
                  </label>
                  <label className="grid gap-2 text-sm font-medium text-[#625650]">
                    Adresse e-mail
                    <input
                      value={profileFields.email}
                      onChange={(event) =>
                        setProfileField('email', event.target.value)
                      }
                      type="email"
                      autoComplete="email"
                      required
                      className="h-12 rounded-lg border border-[#d8d1cc] px-4 outline-none transition focus:border-[#a87968]"
                    />
                  </label>
                  {emailRequiresReauth && (
                    <label className="grid gap-2 text-sm font-medium text-[#625650]">
                      Mot de passe actuel pour confirmer le changement d’e-mail
                      <input
                        value={profileFields.currentPassword}
                        onChange={(event) =>
                          setProfileField(
                            'currentPassword',
                            event.target.value,
                          )
                        }
                        type="password"
                        autoComplete="current-password"
                        required
                        className="h-12 rounded-lg border border-[#d8d1cc] px-4 outline-none transition focus:border-[#a87968]"
                      />
                    </label>
                  )}
                  <label className="grid gap-2 text-sm font-medium text-[#625650]">
                    Téléphone
                    <input
                      value={profileFields.tel}
                      onChange={(event) =>
                        setProfileField('tel', event.target.value)
                      }
                      type="tel"
                      autoComplete="tel"
                      maxLength={32}
                      className="h-12 rounded-lg border border-[#d8d1cc] px-4 outline-none transition focus:border-[#a87968]"
                    />
                  </label>
                  <label className="grid gap-2 text-sm font-medium text-[#625650]">
                    Adresse de livraison
                    <textarea
                      value={profileFields.adresseLivraison}
                      onChange={(event) =>
                        setProfileField(
                          'adresseLivraison',
                          event.target.value,
                        )
                      }
                      autoComplete="street-address"
                      maxLength={500}
                      rows={3}
                      className="resize-y rounded-lg border border-[#d8d1cc] px-4 py-3 outline-none transition focus:border-[#a87968]"
                    />
                  </label>
                </div>

                <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-[#f3efeb] pt-5">
                  <button
                    type="button"
                    disabled={isSavingProfile}
                    onClick={() => {
                      setProfileFields({
                        name: user?.name ?? '',
                        email: user?.email ?? '',
                        tel: user?.tel ?? '',
                        adresseLivraison: user?.adresseLivraison ?? '',
                        currentPassword: '',
                      })
                      setIsEditingProfile(false)
                    }}
                    className="min-h-11 rounded-lg border border-[#e8ddd3] px-4 text-sm text-[#625650] transition hover:bg-[#faf8f6] disabled:opacity-60"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    className="min-h-11 rounded-lg bg-[#302724] px-5 text-sm font-medium text-white transition hover:bg-[#51413a] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSavingProfile
                      ? 'Enregistrement…'
                      : 'Enregistrer les modifications'}
                  </button>
                </div>
              </form>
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
                    disabled={!user}
                    onClick={() => setIsEditingProfile(true)}
                    className="min-h-11 rounded-lg border border-[#c8c0bb] px-4 text-sm text-[#625650] transition hover:bg-[#faf8f6] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Modifier le profil
                  </button>
                </div>

                <dl className="divide-y divide-[#f3efeb]">
                  <div className="grid gap-1 py-5 sm:grid-cols-[180px_1fr] sm:gap-4">
                    <dt className="text-sm text-[#8d817a]">Nom complet</dt>
                    <dd className="font-medium text-[#302724]">
                      {user?.name || 'À renseigner'}
                    </dd>
                  </div>
                  <div className="grid gap-1 py-5 sm:grid-cols-[180px_1fr] sm:gap-4">
                    <dt className="text-sm text-[#8d817a]">Adresse e-mail</dt>
                    <dd className="break-all font-medium text-[#302724]">
                      {user?.email || 'À renseigner'}
                    </dd>
                  </div>
                  <div className="grid gap-1 py-5 sm:grid-cols-[180px_1fr] sm:gap-4">
                    <dt className="text-sm text-[#8d817a]">Téléphone</dt>
                    <dd className="font-medium text-[#302724]">
                      {user?.tel?.trim() || 'Non renseigné'}
                    </dd>
                  </div>
                  <div className="grid gap-1 py-5 sm:grid-cols-[180px_1fr] sm:gap-4">
                    <dt className="text-sm text-[#8d817a]">
                      Adresse de livraison
                    </dt>
                    <dd className="whitespace-pre-line font-medium text-[#302724]">
                      {user?.adresseLivraison?.trim() || 'Non renseignée'}
                    </dd>
                  </div>
                </dl>
              </section>
            )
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

function getAccountErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = error.code
    if (typeof code === 'string') {
      const messages: Record<string, string> = {
        'auth/email-already-in-use':
          'Cette adresse e-mail est déjà associée à un compte.',
        'auth/invalid-credential':
          'Le mot de passe actuel est incorrect ou les identifiants sont invalides.',
        'auth/invalid-email': 'L’adresse e-mail saisie est invalide.',
        'auth/network-request-failed':
          'La connexion a échoué. Vérifiez votre accès Internet et réessayez.',
        'auth/requires-recent-login':
          'Reconnectez-vous avant de modifier cette information.',
        'auth/too-many-requests':
          'Trop de tentatives. Veuillez patienter avant de réessayer.',
        'auth/weak-password':
          'Le nouveau mot de passe ne respecte pas les exigences de sécurité.',
        'auth/wrong-password': 'Le mot de passe actuel est incorrect.',
      }
      if (messages[code]) return messages[code]
    }
  }

  return error instanceof Error
    ? error.message
    : 'Une erreur inattendue est survenue.'
}
