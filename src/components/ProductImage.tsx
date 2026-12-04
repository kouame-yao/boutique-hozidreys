import { ImageIcon } from 'lucide-react'
import { useState } from 'react'

export default function ProductImage({
  src,
  alt,
  className = '',
  width = 1200,
  loading = 'lazy',
}: {
  src?: string
  alt: string
  className?: string
  width?: number
  loading?: 'eager' | 'lazy'
}) {
  const [failedSource, setFailedSource] = useState<string | undefined>()

  if (!src || failedSource === src) {
    return (
      <div
        role="img"
        aria-label={`Photo indisponible : ${alt}`}
        className={`flex items-center justify-center bg-[#f7f0eb] text-[#a87968] ${className}`}
      >
        <ImageIcon size={28} aria-hidden="true" />
      </div>
    )
  }

  return (
    <img
      src={getProductImageUrl(src, width)}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => setFailedSource(src)}
      className={className}
    />
  )
}

export function getProductImageUrl(src: string, width: number) {
  const uploadPath = '/image/upload/'
  if (!src.startsWith('https://res.cloudinary.com/')) return src

  const uploadIndex = src.indexOf(uploadPath)
  if (uploadIndex === -1) return src

  const transformationIndex = uploadIndex + uploadPath.length
  const firstPathSegment = src.slice(transformationIndex).split('/')[0]
  if (firstPathSegment.split(',').some((part) => /^(f|q|c|w)_/.test(part))) {
    return src
  }

  const safeWidth = Math.max(1, Math.round(width))
  return `${src.slice(0, transformationIndex)}f_auto,q_auto:best,c_limit,w_${safeWidth}/${src.slice(transformationIndex)}`
}

export async function validateProductImageFile(file: File) {
  const acceptedTypes = [
    'image/avif',
    'image/jpeg',
    'image/png',
    'image/webp',
  ]
  if (!acceptedTypes.includes(file.type)) {
    return 'Choisissez une image au format JPEG, PNG, WebP ou AVIF.'
  }
  if (file.size > 10 * 1024 * 1024) {
    return 'Chaque image doit peser moins de 10 Mo.'
  }

  if (typeof createImageBitmap !== 'function') return null

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    return 'Ce fichier ne peut pas être lu comme une image valide.'
  }

  const isTooSmall = bitmap.width < 640 || bitmap.height < 640
  bitmap.close()
  if (isTooSmall) {
    return 'La photo est trop petite. Choisissez une image d’au moins 640 × 640 pixels.'
  }

  return null
}
