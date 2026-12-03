import ContactScrenn from '#/components/Screens/client/ContactScrenn'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_app/contact')({
  component: ContactScrenn,
})
