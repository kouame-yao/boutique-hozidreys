import TitleBar from '#/components/TitleBar'
import { useAuth } from '#/hook/auth'
import { useAddCommande } from '#/hook/admin-query-hook/commande'
import { saveMissingDeliveryDetailsFn } from '#/servers/login'
import type { productType } from '#/schema'
import { useStoreCart } from '#/store/productStore'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import z from 'zod'

const deliveryFormSchema = z.object({
  name: z.string().trim().min(2, 'Entrez votre nom'),
  email: z.union([z.string().trim().email('E-mail invalide'), z.literal('')]),
  phone: z.string().trim().min(8, 'Entrez un numéro de téléphone valide'),
  deliveryType: z.enum(['abidjan', 'expedition']),
  destination: z.string().trim().min(1, 'Sélectionnez une destination'),
  address: z.string().trim().min(5, 'Entrez une adresse complète'),
  paymentMethod: z.enum(['À la livraison', 'Wave', 'Orange Money', 'MTN MoMo']),
})

type DeliveryFormValues = z.infer<typeof deliveryFormSchema>

const abidjanCommunes = [
  'Abobo',
  'Adjamé',
  'Attécoubé',
  'Cocody',
  'Koumassi',
  'Marcory',
  'Plateau',
  'Port-Bouët',
  'Treichville',
  'Yopougon',
  'Anyama',
  'Bingerville',
  'Songon',
]

const cities = [
  'Abengourou',
  'Agboville',
  'Bondoukou',
  'Bouaké',
  'Daloa',
  'Divo',
  'Gagnoa',
  'Korhogo',
  'Man',
  'San-Pedro',
  'Soubré',
  'Yamoussoukro',
]

function DeliveryScreen({ product = [] }: { product?: productType[] }) {
  const [submitting, setSubmitting] = useState(false)
  const { cart, clearCart, total } = useStoreCart()
  const { setUser, user } = useAuth()
  const addCommande = useAddCommande()
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    watch,
    resetField,
    getValues,
    reset,
    formState: { errors },
  } = useForm<DeliveryFormValues>({
    resolver: zodResolver(deliveryFormSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      deliveryType: 'abidjan',
      destination: '',
      address: '',
      paymentMethod: 'À la livraison',
    },
  })

  const deliveryType = watch('deliveryType')
  const paymentMethod = watch('paymentMethod')

  useEffect(() => {
    if (!user) return

    const currentValues = getValues()
    reset({
      ...currentValues,
      name: currentValues.name || user.name,
      email: currentValues.email || user.email || '',
      phone: currentValues.phone || user.tel || '',
      address: currentValues.address || user.adresseLivraison || '',
    })
  }, [getValues, reset, user])

  useEffect(() => {
    resetField('destination')
  }, [deliveryType, resetField])

  const subtotal = total?.({ cart, product }) ?? 0
  const deliveryFee = deliveryType === 'abidjan' ? 1500 : 3500
  const hasStockIssue = cart.some((item) => {
    const inventoryProduct = product.find(
      (candidate) => candidate.id === item.productId,
    )
    const available = Math.max(0, Math.floor(inventoryProduct?.stock ?? 0))
    return !inventoryProduct || item.quantity > available
  })

  const submitOrder = async (values: DeliveryFormValues) => {
    if (cart.length === 0) {
      toast.error('Votre panier est vide')
      return
    }
    if (hasStockIssue) {
      toast.error(
        'Une quantité dépasse le stock disponible. Modifiez votre panier.',
      )
      return
    }

    setSubmitting(true)
    try {
      await addCommande.mutateAsync({
        customer: values.name,
        amount: subtotal + deliveryFee,
        status: 'Nouvelle',
        items: cart,
        phone: values.phone,
        address: `${values.deliveryType === 'abidjan' ? 'Livraison Grand Abidjan' : 'Expédition'} - ${values.destination} - ${values.address}`,
        paymentMethod: values.paymentMethod,
      })

      if (
        user &&
        (!user.tel?.trim() || !user.adresseLivraison?.trim())
      ) {
        try {
          const updated = await saveMissingDeliveryDetailsFn({
            data: {
              tel: values.phone,
              adresseLivraison: values.address,
            },
          })
          if (updated) {
            setUser({
              ...user,
              tel: user.tel?.trim() ? user.tel : values.phone,
              adresseLivraison: user.adresseLivraison?.trim()
                ? user.adresseLivraison
                : values.address,
            })
          }
        } catch (error) {
          console.error('Échec de mise à jour des coordonnées de livraison', error)
          toast.error(
            'Commande confirmée, mais les coordonnées manquantes n’ont pas pu être enregistrées sur votre compte.',
          )
        }
      }

      clearCart()
      toast.success('Votre commande a été confirmée')
      void navigate({ to: '/orders' })
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Impossible de confirmer la commande',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="md:flex md:items-start gap-[60px] xl:gap-[100px]">
      <section className="w-full md:max-w-[575px]">
        <TitleBar suject="delivery" complement="information" bar="right" />

        <form onSubmit={handleSubmit(submitOrder)} id="delivery-order-form">
          <div className="mb-[29px] mt-[32px]">
            <input
              {...register('name')}
              placeholder="Nom"
              type="text"
              className="px-3 h-[51px] w-full border border-[#C5C5C5] outline-none focus:border-black"
            />

            {errors.name && (
              <p className="text-sm text-red-600">{errors.name.message}</p>
            )}
          </div>

          <div className="grid md:grid-cols-2 gap-[15px] mb-[29px]">
            <input
              {...register('email')}
              placeholder="Adresse e-mail"
              type="email"
              className="px-3 h-[51px] border border-[#C5C5C5] outline-none focus:border-black"
            />
            <input
              {...register('phone')}
              placeholder="Téléphone (+225...)"
              type="tel"
              className="px-3 h-[51px] border border-[#C5C5C5] outline-none focus:border-black"
            />
            {errors.email && (
              <p className="text-sm text-red-600">{errors.email.message}</p>
            )}
            {errors.phone && (
              <p className="text-sm text-red-600">{errors.phone.message}</p>
            )}
          </div>

          <fieldset className="mb-[29px]">
            <legend className="mb-[12px] font-medium">Mode de réception</legend>
            <div className="grid sm:grid-cols-2 gap-[12px]">
              <label
                className={`cursor-pointer border p-4 ${deliveryType === 'abidjan' ? 'border-black bg-[#F7F7F7]' : 'border-[#C5C5C5]'}`}
              >
                <input
                  {...register('deliveryType')}
                  className="mr-2"
                  type="radio"
                  value="abidjan"
                />
                <span className="font-medium">Livraison à Abidjan</span>
                <span className="block text-sm text-[#777] mt-1">
                  Grand Abidjan - 1 500 FCFA
                </span>
              </label>
              <label
                className={`cursor-pointer border p-4 ${deliveryType === 'expedition' ? 'border-black bg-[#F7F7F7]' : 'border-[#C5C5C5]'}`}
              >
                <input
                  {...register('deliveryType')}
                  className="mr-2"
                  type="radio"
                  value="expedition"
                />
                <span className="font-medium">Expédition</span>
                <span className="block text-sm text-[#777] mt-1">
                  Autres villes - 3 500 FCFA
                </span>
              </label>
            </div>
          </fieldset>

          <div className="mb-[29px]">
            <label className="block mb-2 font-medium">
              {deliveryType === 'abidjan'
                ? 'Commune / ville du Grand Abidjan'
                : 'Ville d’expédition'}
            </label>
            <select
              {...register('destination')}
              className="px-3 h-[51px] w-full border border-[#C5C5C5] bg-white outline-none"
            >
              <option value="">
                {deliveryType === 'abidjan'
                  ? 'Sélectionnez une commune'
                  : 'Sélectionnez une ville'}
              </option>
              {(deliveryType === 'abidjan' ? abidjanCommunes : cities).map(
                (item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ),
              )}
            </select>
            {errors.destination && (
              <p className="mt-1 text-sm text-red-600">
                {errors.destination.message}
              </p>
            )}
          </div>

          <input
            {...register('address')}
            placeholder={
              deliveryType === 'abidjan'
                ? 'Adresse précise (quartier, rue, repère)'
                : 'Adresse complète ou agence de destination'
            }
            type="text"
            className="px-3 h-[51px] border border-[#C5C5C5] outline-none focus:border-black w-full mb-[29px]"
          />
          {errors.address && (
            <p className="-mt-6 mb-[29px] text-sm text-red-600">
              {errors.address.message}
            </p>
          )}

          <fieldset>
            <legend className="mb-[12px] font-medium">Mode de paiement</legend>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-[10px]">
              {['À la livraison', 'Wave', 'Orange Money', 'MTN MoMo'].map(
                (method) => (
                  <label
                    key={method}
                    className={`h-[53px] cursor-pointer border flex items-center justify-center text-center text-sm px-2 ${paymentMethod === method ? 'border-black bg-[#F7F7F7]' : 'border-[#C5C5C5]'}`}
                  >
                    <input
                      {...register('paymentMethod')}
                      className="sr-only"
                      type="radio"
                      value={method}
                    />
                    {method}
                  </label>
                ),
              )}
            </div>
          </fieldset>
        </form>
      </section>

      <aside className="mt-[47px] md:min-w-[545px]">
        <TitleBar suject="cart" complement="totals" bar="right" />
        <div className="flex flex-col mt-[10px]">
          <div className="py-3 border-b border-[#E5E5E5] md:w-[645px] flex items-center justify-between">
            <p className="md:text-[16px] font-medium">Sous-total</p>
            <p className="md:text-[16px] font-medium">
              {subtotal.toLocaleString('fr-FR')} FCFA
            </p>
          </div>
          <div className="py-3 border-b border-[#E5E5E5] md:w-[645px] flex items-center justify-between">
            <p className="md:text-[16px] font-medium">
              {deliveryType === 'abidjan' ? 'Livraison Abidjan' : 'Expédition'}
            </p>
            <p className="md:text-[16px] font-medium">
              {deliveryFee.toLocaleString('fr-FR')} FCFA
            </p>
          </div>
          <div className="py-3 flex items-center justify-between md:w-[645px]">
            <p className="md:text-[16px] font-medium">Total</p>
            <p className="md:text-[16px] font-medium">
              {(subtotal + deliveryFee).toLocaleString('fr-FR')} FCFA
            </p>
          </div>
        </div>

        <div className="text-center md:text-end mt-[48px]">
          {hasStockIssue && (
            <p
              role="alert"
              className="mb-4 text-left text-sm leading-6 text-red-700 md:text-right"
            >
              Une quantité dépasse le stock disponible. Modifiez votre panier.
            </p>
          )}
          <button
            type="submit"
            form="delivery-order-form"
            disabled={submitting || hasStockIssue || cart.length === 0}
            className="w-[262px] h-[58px] text-white bg-black disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Confirmation...' : 'Confirmer la commande'}
          </button>
        </div>
      </aside>
    </main>
  )
}

export default DeliveryScreen
