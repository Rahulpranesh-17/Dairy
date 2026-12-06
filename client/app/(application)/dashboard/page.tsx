import { redirect } from 'next/navigation'
import { getSession } from '@/lib/server-data'

export default async function Dashboard() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (session.role === 'CUSTOMER') redirect('/dashboard/customer')
  if (session.role === 'VENDOR') redirect('/dashboard/vendor')
  redirect('/dashboard/admin')
}
