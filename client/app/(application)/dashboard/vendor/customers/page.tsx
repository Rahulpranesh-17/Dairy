import DirectoryView, { type DirectoryRow } from '../../DirectoryView'
import VendorPageError from '../VendorPageError'
import { getCurrentVendor } from '../vendor-data'
import { graphqlRequest } from '@/lib/server-data'

type Street = {
  streetName: string
  customers: { id: string; username: string; contactNumber: string }[]
}

type Connection<T> = { edges: { node: T }[] }

export default async function VendorCustomersPage() {
  let rows: DirectoryRow[] = []
  let errorMessage = ''

  try {
    const vendor = await getCurrentVendor()
    const result = await graphqlRequest<{ streets: Connection<Street> }>(
      `query VendorCustomers($filter: [Map]) {
        streets(first: 100, last: 100, filter: $filter) {
          edges { node { streetName customers { id username contactNumber } } }
        }
      }`,
      { filter: [{ key: 'vendor', value: vendor.id }] }
    )
    const customers = new Map<string, DirectoryRow>()
    for (const { node } of result.streets.edges) {
      for (const customer of node.customers) {
        customers.set(customer.id, { ...customer, streetName: node.streetName })
      }
    }
    rows = [...customers.values()]
  } catch (requestError) {
    errorMessage = requestError instanceof Error ? requestError.message : 'Unable to load your assigned customers.'
  }

  if (errorMessage) return <VendorPageError message={errorMessage} />

  return (
    <DirectoryView
      title='Assigned customers'
      eyebrow='VENDOR WORKSPACE'
      description='Customers assigned to your delivery routes.'
      resource='customer'
      totalCount={rows.length}
      rows={rows}
      columns={[
        { key: 'username', label: 'Customer' },
        { key: 'contactNumber', label: 'Contact number' },
        { key: 'streetName', label: 'Street' }
      ]}
    />
  )
}
