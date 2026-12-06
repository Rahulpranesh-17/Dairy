import { notFound } from 'next/navigation'
import LoginForm from '../LoginForm'

const roles = {
  admin: 'ADMIN',
  customer: 'CUSTOMER',
  vendor: 'VENDOR'
} as const

export default async function RoleLoginPage({ params }: { params: Promise<{ role: string }> }) {
  const { role } = await params
  const userRole = roles[role as keyof typeof roles]
  if (!userRole) notFound()

  return <LoginForm role={userRole} />
}
