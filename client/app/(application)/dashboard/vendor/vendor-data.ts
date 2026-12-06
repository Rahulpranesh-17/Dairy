import 'server-only'
import { redirect } from 'next/navigation'
import { getSession, graphqlRequest } from '@/lib/server-data'

export type VendorProfile = {
  id: string
  username: string
  contactNumber: string
  userRole: string
  commissionPercentage: string | number
  billingCycle: string
}

type Connection<T> = { edges: { node: T }[] }

export async function getCurrentVendor(): Promise<VendorProfile> {
  const session = await getSession()
  if (!session) redirect('/login/vendor')
  if (session.role !== 'VENDOR') redirect(session.role === 'ADMIN' ? '/dashboard/admin' : '/dashboard/customer')

  const result = await graphqlRequest<{ vendors: Connection<VendorProfile> }>(
    `query CurrentVendor($filter: [Map]) {
      vendors(first: 1, last: 1, filter: $filter) {
        edges { node { id username contactNumber userRole commissionPercentage billingCycle } }
      }
    }`,
    { filter: [{ key: 'contactNumber', value: session.contactNumber }] }
  )
  const vendor = result.vendors.edges[0]?.node
  if (!vendor) throw new Error('Your vendor account could not be found.')
  return vendor
}
