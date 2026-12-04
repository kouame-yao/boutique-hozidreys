import FormField from '#/components/FormField'
import Loader from '#/components/Loader'
import ProductImage, {
  validateProductImageFile,
} from '#/components/ProductImage'
import { useAllCat } from '#/hook/admin-query-hook/categorie'
import {
  useAddProd,
  useAllAdminProd,
  useUpdateProd,
} from '#/hook/admin-query-hook/product'
import type { AdminPage } from '#/hook/current-page-admin'
import { productSchema } from '#/schema'
import type { productType } from '#/schema'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ImagePlus, X } from 'lucide-react'
import React, { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import type { z } from 'zod'
import { AdminPageHeader } from './AdminShared'

export default function NewProduct({
  setPageLayout,
}: {
  setPageLayout: (value: AdminPage) => void
}) {
  const addProductForm = useForm<
    z.input<typeof productSchema>,
    unknown,
    productType
  >({
    resolver: zodResolver(productSchema),
    defaultValues: {
      sold: 0,
      price: 0,
      promotionalPrice: 0,
      lowStockThreshold: 5,
      images: [],
    },
  })
  const addProductMutation = useAddProd()
  const allProductsQuery = useAllAdminProd()
  const updateProductMutation = useUpdateProd()
  const setProductFormValue = addProductForm.setValue
  const [selectedArchivedProductId, setSelectedArchivedProductId] = useState('')

  useEffect(() => {
    setProductFormValue('sku', generateProductSku())
  }, [setProductFormValue])

  const archivedProducts =
    allProductsQuery.data?.filter((product) => product.archived) ?? []
  const [photos, setPhotos] = useState<{ file: File; preview: string }[]>([])
  const photosRef = useRef(photos)

  useEffect(() => {
    photosRef.current = photos
  }, [photos])

  useEffect(
    () => () => {
      photosRef.current.forEach(({ preview }) => URL.revokeObjectURL(preview))
    },
    [],
  )

  const allCategorieQuery = useAllCat()
  const dataCategorieQuery = allCategorieQuery.data ?? []

  const errors = addProductForm.formState.errors

  const onSubmitAddProduct = async (data: productType) => {
    try {
      const images = await Promise.all(
        photos.map(async ({ file }) => {
          const result = await uploadImage(file)
          return result.secure_url
        }),
      )

      await addProductMutation.mutateAsync({
        ...data,
        sold: 0,
        images,
        lowStockThreshold: Number(data.lowStockThreshold),
      })
      toast.success('Produit ajouté avec succès')
      photos.forEach(({ preview }) => URL.revokeObjectURL(preview))
      setPhotos([])
      addProductForm.reset({
        name: '',
        sku: generateProductSku(),
        category: '',
        sold: 0,
        price: 0,
        promotionalPrice: 0,
        lowStockThreshold: 5,
        description: '',
        ingredients: '',
        usageInstructions: '',
        images: [],
      })
      setPageLayout('products')
    } catch (error) {
      console.error("Erreur lors de l'ajout du produit :", error)
      toast.error("Impossible d'ajouter le produit.", {
        description:
          error instanceof Error ? error.message : 'Erreur inconnue.',
      })
    }
  }

  const onRestoreArchivedProduct = async () => {
    const archivedProduct = archivedProducts.find(
      (product) => product.id === selectedArchivedProductId,
    )
    if (!archivedProduct?.id) return

    try {
      await updateProductMutation.mutateAsync({
        id: archivedProduct.id,
        archived: false,
      })
      toast.success(`${archivedProduct.name} réactivé.`)
      setPageLayout('products')
    } catch (error) {
      toast.error('Impossible de réactiver le produit.', {
        description:
          error instanceof Error ? error.message : 'Erreur inconnue.',
      })
    }
  }

  const onsubmitPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget
    const selectedFiles = Array.from(input.files ?? [])
    input.value = ''
    const availableSlots = Math.max(0, 4 - photos.length)
    const validFiles: File[] = []
    const errors: string[] = []

    const validations = await Promise.all(
      selectedFiles.map(async (file) => ({
        file,
        error: await validateProductImageFile(file),
      })),
    )
    validations.forEach(({ file, error }) => {
      if (error) errors.push(`${file.name}: ${error}`)
      else validFiles.push(file)
    })

    if (errors.length) {
      toast.error('Certaines photos n’ont pas été ajoutées.', {
        description: errors.join(' '),
      })
    }
    if (validFiles.length > availableSlots) {
      toast.error('Vous pouvez ajouter jusqu’à 4 photos par produit.')
    }

    setPhotos((prev) => [
      ...prev,
      ...validFiles.slice(0, availableSlots).map((file) => ({
        file,
        preview: URL.createObjectURL(file),
      })),
    ])
  }

  const removeFile = (indexToRemove: number) => {
    setPhotos((prev) => {
      const removed = prev[indexToRemove]
      URL.revokeObjectURL(removed.preview)
      return prev.filter((_, index) => index !== indexToRemove)
    })
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="CATALOGUE"
        title="Ajouter un produit"
        description="Complétez les informations pour enrichir votre boutique."
        action={
          <button
            onClick={() => setPageLayout('products')}
            type="button"
            className="inline-flex items-center gap-2 rounded-xl border border-[#e7ddd5] bg-white px-4 py-3 text-sm font-medium text-[#625650]"
          >
            <ArrowLeft size={17} />
            Retour aux produits
          </button>
        }
      />
      {archivedProducts.length > 0 && (
        <section className="space-y-4 rounded-2xl border border-[#e7ddd5] bg-[#faf8f6] p-5 sm:p-6">
          <div>
            <h2 className="font-semibold text-[#302724]">
              Réutiliser un produit archivé
            </h2>
            <p className="mt-1 text-sm text-[#8d817a]">
              Réactivez un produit existant pour éviter de le créer en double.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <select
              value={selectedArchivedProductId}
              onChange={(event) =>
                setSelectedArchivedProductId(event.target.value)
              }
              aria-label="Choisir un produit archivé à réactiver"
              className={`${inputClass} sm:max-w-md`}
            >
              <option value="">Choisir un produit archivé</option>
              {archivedProducts.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} — {product.sku}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={
                !selectedArchivedProductId || updateProductMutation.isPending
              }
              onClick={() => void onRestoreArchivedProduct()}
              className="rounded-xl bg-[#302724] px-4 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Réactiver le produit
            </button>
          </div>
        </section>
      )}
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <form
          onSubmit={addProductForm.handleSubmit(onSubmitAddProduct)}
          className="space-y-5 rounded-2xl border border-[#eee8e2] bg-white p-5 sm:p-7"
        >
          <FormField label="Nom du produit" error={errors.name?.message}>
            <input
              {...addProductForm.register('name')}
              placeholder="Ex. Crème hydratante au karité"
              className={inputClass}
            />
          </FormField>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Référence (SKU)" error={errors.sku?.message}>
              <input
                {...addProductForm.register('sku')}
                readOnly
                aria-readonly="true"
                placeholder="Génération automatique..."
                className={`${inputClass} bg-[#faf8f6] text-[#8d817a]`}
              />
              <p className="mt-1.5 text-xs text-[#8d817a]">
                Référence générée automatiquement.
              </p>
            </FormField>
            <FormField label="Catégorie" error={errors.category?.message}>
              <select
                className={inputClass}
                defaultValue=""
                {...addProductForm.register('category')}
              >
                <option value="">Sélectionnez une catégorie</option>
                {dataCategorieQuery.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <FormField label="Prix (FCFA)" error={errors.price?.message}>
              <input
                {...addProductForm.register('price', { valueAsNumber: true })}
                min="1"
                type="number"
                placeholder="12500"
                className={inputClass}
              />
            </FormField>
            <FormField
              label="Prix promotionnel (facultatif)"
              error={errors.promotionalPrice?.message}
            >
              <input
                defaultValue={0}
                {...addProductForm.register('promotionalPrice', {
                  valueAsNumber: true,
                })}
                type="number"
                min={0}
                placeholder="Ex. 10 000"
                className={inputClass}
              />
              <p className="mt-1.5 text-xs text-[#8d817a]">
                Doit être inférieur au prix normal.
              </p>
            </FormField>
            <FormField
              label="Seuil d’alerte stock bas"
              error={errors.lowStockThreshold?.message}
            >
              <input
                {...addProductForm.register('lowStockThreshold', {
                  valueAsNumber: true,
                })}
                min="0"
                type="number"
                defaultValue="5"
                className={inputClass}
              />
            </FormField>
          </div>
          <FormField label="Description" error={errors.description?.message}>
            <textarea
              {...addProductForm.register('description')}
              rows={5}
              placeholder="Présentez les bienfaits et les caractéristiques du produit..."
              className={inputClass}
            />
          </FormField>
          <FormField label="Ingrédients" error={errors.ingredients?.message}>
            <textarea
              {...addProductForm.register('ingredients')}
              rows={3}
              placeholder="Ex. Beurre de karité, aloe vera, vitamine E..."
              className={inputClass}
            />
          </FormField>
          <div className="flex flex-wrap justify-end gap-3 border-t border-[#f3efeb] pt-5">
            <button
              type="button"
              onClick={() => setPageLayout('products')}
              className="rounded-xl border border-[#e7ddd5] px-5 py-3 text-sm font-medium text-[#625650]"
            >
              Annuler
            </button>
            <button
              disabled={addProductMutation.isPending}
              type="submit"
              className="rounded-xl bg-[#302724] px-5 py-3 text-sm font-medium text-white"
            >
              <Loader
                isloading={addProductMutation.isPending}
                title={'Enregistrer le produit'}
              />
            </button>
          </div>
        </form>

        <aside className="space-y-4 rounded-2xl border border-[#eee8e2] bg-white p-5 sm:p-6">
          <div>
            <h2 className="font-semibold text-[#302724]">Photos du produit</h2>
            <p className="mt-1 text-sm text-[#8d817a]">
            Ajoutez jusqu’à 4 photos nettes · {photos.length}/4
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {photos.map(({ preview }, index) => (
              <div
                key={preview}
                className="group relative flex aspect-square items-center justify-center overflow-hidden rounded-xl border border-[#eee8e2] bg-white"
              >
                {index === 0 && (
                  <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2 py-1 text-[10px] font-medium text-[#625650]">
                    Photo principale
                  </span>
                )}

                <ProductImage
                  src={preview}
                  alt={`Aperçu de la photo ${index + 1}`}
                  width={720}
                  className="h-full w-full object-contain p-2"
                />

                <button
                  onClick={() => removeFile(index)}
                  type="button"
                  aria-label="Supprimer la photo"
                  className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-[#71655e]"
                >
                  <X size={15} />
                </button>
              </div>
            ))}

            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#ddcec3] bg-[#faf8f6] px-3 text-center">
              <span className="mb-2 flex size-10 items-center justify-center rounded-full bg-white text-[#a87968] shadow-sm">
                <ImagePlus size={20} />
              </span>
              <span className="text-xs font-medium text-[#625650]">
                Ajouter une photo
              </span>
              <input
                onChange={onsubmitPhotos}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                multiple
                disabled={photos.length >= 4}
                className="sr-only"
                aria-label="Sélectionner des photos du produit"
              />
            </label>
          </div>
          <div className="rounded-xl bg-[#f7f0eb] p-4 text-sm leading-6 text-[#765f53]">
            JPEG, PNG, WebP ou AVIF · 10 Mo maximum · 640 × 640 px minimum.
            Utilisez des photos originales pour un rendu net.
          </div>
        </aside>
      </div>
    </div>
  )
}

const inputClass =
  'w-full rounded-xl border border-[#eee8e2] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#c6a18f]'

const generateProductSku = () =>
  `HOZ-${crypto.randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase()}`

type CloudinaryUploadResult = {
  secure_url: string
}

export const uploadImage = async (
  file: File,
): Promise<CloudinaryUploadResult> => {
  const validationError = await validateProductImageFile(file)
  if (validationError) throw new Error(validationError)

  const cloudName = 'p8kuxr91'
  const uploadPreset = 'hoziupload'

  const formData = new FormData()

  formData.append('file', file)
  formData.append('upload_preset', uploadPreset)
  formData.append('folder', 'hozi/products')

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: 'POST',
      body: formData,
    },
  )

  if (!response.ok) {
    throw new Error("Erreur lors de l'upload de l'image")
  }

  const result: unknown = await response.json()
  if (
    typeof result !== 'object' ||
    result === null ||
    !('secure_url' in result) ||
    typeof result.secure_url !== 'string'
  ) {
    throw new Error("L'URL de l'image est absente de la réponse Cloudinary")
  }

  return { secure_url: result.secure_url }
}
