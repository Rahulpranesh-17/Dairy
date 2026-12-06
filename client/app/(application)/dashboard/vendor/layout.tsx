import type { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/server-data'

export default async function VendorLayout({ children }: { children: ReactNode }) {
  const session = await getSession()
  if (!session) redirect('/login/vendor')
  if (session.role !== 'VENDOR') redirect(session.role === 'ADMIN' ? '/dashboard/admin' : '/dashboard/customer')

  return children
}
