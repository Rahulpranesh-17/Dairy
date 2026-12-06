import type { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/server-data'

export default async function CustomerLayout({ children }: { children: ReactNode }) {
  const session = await getSession()
  if (!session) redirect('/login/customer')
  if (session.role !== 'CUSTOMER') redirect(session.role === 'ADMIN' ? '/dashboard/admin' : '/dashboard/vendor')

  return children
}
