import Loader from '#/components/Loader'
import SubscriptionNow from '#/components/SubscriptionNow'

import { useConnectedUser, useCreateUser } from '#/hook/login'
import { UserSchema, UserSchemaConnect, type UserType } from '#/servers/login'

import { zodResolver } from '@hookform/resolvers/zod'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { FirebaseError } from 'firebase/app'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

export const Route = createFileRoute('/_app/login')({
  loader: async () => {},
  component: LoginScreen,
})

function LoginScreen() {
  const [toggle, setToggle] = useState(false)
  const navigate = useNavigate()
  const [isloading, setIsloading] = useState<boolean>(false)
  const createUser = useCreateUser()
  const connectedUser = useConnectedUser()

  const submitHandle = (email: string, password: string, name?: string) => {
    setIsloading(true)
    if (toggle) {
      return void createUser.mutate(
        { name: name ?? '', email: email, password: password },
        {
          onSuccess: () => {},
          onError: (error) => {
            const e = error as FirebaseError
            toast.error(e.message.replace('Firebase: ', ''))
          },
          onSettled: () => setIsloading(false),
        },
      )
    }

    if (!toggle) {
      return void connectedUser.mutate(
        { email: email, password: password },
        {
          onSuccess: () => {
            toast.success('Vous etes connectez')
            navigate({ to: '/' })
          },
          onError: (error) => {
            console.log(error)

            if (error instanceof Error && error.message === 'ACCOUNT_BANNED') {
              toast.error(
                'Ce compte est suspendu. Contactez l’administration pour plus d’informations.',
              )
              return
            }

            const e = error as FirebaseError
            toast.error(e.message.replace('Firebase: ', ''))
          },
          onSettled: () => setIsloading(false),
        },
      )
    }
  }
  return (
    <div>
      {!toggle && (
        <SignIn
          setToggle={setToggle}
          submitHandle={submitHandle}
          isloading={isloading}
        />
      )}
      {toggle && (
        <SignUp
          setToggle={setToggle}
          submitHandle={submitHandle}
          isloading={isloading}
        />
      )}
      <SubscriptionNow />
    </div>
  )
}

const SignIn = ({
  setToggle,
  submitHandle,
  isloading,
}: {
  setToggle: (value: boolean) => void
  submitHandle: (email: string, password: string) => void
  isloading: boolean
}) => {
  const connectedUserForm = useForm({
    resolver: zodResolver(UserSchemaConnect),
  })
  const error = connectedUserForm.formState.errors
  return (
    <main className="grid justify-center items-center place-items-center mb-[528px] mt-[189px] ">
      <div className="text-center place-items-center">
        <div className="flex items-center gap-x-2 mb-[40px] ">
          <div className="prata text-[40px] ">Connexion</div>
          <div className="h-[2px] w-6 bg-gray-400 " />
        </div>
      </div>

      <form
        onSubmit={connectedUserForm.handleSubmit(
          async (data: Omit<UserType, 'name'>) => {
            void submitHandle(data.email, data.password)
          },
        )}
      >
        <div>
          <div className="flex flex-col gap-y-[24px] ">
            <label htmlFor="">
              <input
                {...connectedUserForm.register('email')}
                type="text"
                className="md:w-[517px] h-[54px] w-full border px-3 "
                placeholder="Adresse e-mail"
              />
              {error.email && (
                <p className="text-red-800">{error.email?.message}</p>
              )}
            </label>
            <label htmlFor="">
              <input
                {...connectedUserForm.register('password')}
                type="text"
                className="md:w-[517px] h-[54px] w-full border px-3 "
                placeholder="Mot de passe"
              />
              {error.password && (
                <p className="text-red-800">{error.password?.message}</p>
              )}
            </label>
          </div>
          <div className="mt-[24px] flex justify-between">
            <span className="md:text-[16px] ">Mot de passe oublié ?</span>
            <span
              onClick={() => setToggle(true)}
              className="md:text-[16px] cursor-pointer underline "
            >
              Créer un compte
            </span>
          </div>
        </div>

        <button
          type="submit"
          className="w-[151px] h-[53px] text-white  bg-black mt-[44px] flex justify-center items-center "
        >
          <Loader isloading={isloading} title="Se connecter" />
        </button>
      </form>
    </main>
  )
}

const SignUp = ({
  setToggle,
  submitHandle,
  isloading,
}: {
  setToggle: (value: boolean) => void
  submitHandle: (email: string, password: string, name: string) => void
  isloading: boolean
}) => {
  const createUserForm = useForm({
    resolver: zodResolver(UserSchema),
  })

  const error = createUserForm.formState.errors

  return (
    <main className="grid justify-center items-center place-items-center mb-[528px] mt-[189px] ">
      <div className="text-center place-items-center">
        <div className="flex items-center gap-x-2 mb-[40px] ">
          <div className="prata text-[40px] ">Créer un compte</div>
          <div className="h-[2px] w-6 bg-gray-400 " />
        </div>
      </div>

      <form
        onSubmit={createUserForm.handleSubmit(async (data: UserType) => {
          void submitHandle(data.email, data.password, data.name)
        })}
      >
        <div>
          <div className="flex flex-col gap-y-[24px] ">
            <label htmlFor="">
              <input
                {...createUserForm.register('name')}
                type="text"
                className="md:w-[517px] h-[54px] w-full border px-3 "
                placeholder="Nom complet"
              />
              {error.name && (
                <p className="text-red-800">{error.name.message}</p>
              )}
            </label>
            <label htmlFor="">
              <input
                {...createUserForm.register('email')}
                type="text"
                className="md:w-[517px] h-[54px] w-full border px-3 "
                placeholder="Adresse e-mail"
              />
              {error.email && (
                <p className="text-red-800">{error.email.message}</p>
              )}
            </label>
            <label htmlFor="">
              <input
                {...createUserForm.register('password')}
                type="text"
                className="md:w-[517px] h-[54px] w-full border px-3 "
                placeholder="Mot de passe"
              />
              {error.password && (
                <p className="text-red-800">{error.password.message}</p>
              )}
            </label>
          </div>
          <div className="mt-[24px] flex justify-end">
            <span
              onClick={() => setToggle(false)}
              className="md:text-[16px] cursor-pointer underline "
            >
              Se connecter{' '}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-center">
          <button
            type="submit"
            className="w-[151px] h-[53px] text-white  bg-black mt-[44px] text-center place-items-center cursor-pointer"
          >
            <Loader isloading={isloading} title="Créer mon compte" />
          </button>
        </div>
      </form>
    </main>
  )
}
