export function formatDate(date: Date | string | number | undefined): string {
  if (!date) return 'Date inconnue'

  const parsedDate = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(parsedDate.getTime())) return 'Date inconnue'

  return parsedDate
    .toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
}
