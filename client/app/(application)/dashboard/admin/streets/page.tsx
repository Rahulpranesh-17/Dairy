import StreetWorkspace, { type StreetCustomer, type StreetRecord, type StreetVendor } from './StreetWorkspace'
import { graphqlRequest } from '@/lib/server-data'

type StreetConnection = {
  streets: {
    edges: { node: StreetRecord }[]
    totalCount: string | number
  }
}

type CustomerConnection = {
  customers: {
    edges: { node: StreetCustomer }[]
  }
}

type VendorConnection = {
  vendors: {
    edges: { node: StreetVendor }[]
  }
}

export default async function StreetPage() {
  const [streetsResult, customersResult, vendorsResult] = await Promise.allSettled([
    graphqlRequest<StreetConnection>(`query StreetDirectory {
      streets(first: 1000, last: 1000) {
        edges { node { id streetName vendor { id username } customers { id username contactNumber } } }
        totalCount
      }
    }`),
    graphqlRequest<CustomerConnection>(`query StreetCustomers {
      customers(first: 1000) { edges { node { id username contactNumber streetId } } }
    }`),
    graphqlRequest<VendorConnection>(`query StreetVendors {
      vendors(first: 1000, last: 1000, filter: [{ key: "accountStatus", value: "ACTIVE" }]) {
        edges { node { id username contactNumber accountStatus } }
      }
    }`)
  ])

  const errors = [streetsResult, customersResult, vendorsResult]
    .filter((result): result is PromiseRejectedResult => result.status === 'rejected')
    .map(result => (result.reason instanceof Error ? result.reason.message : 'Unable to load street assignments.'))

  return (
    <StreetWorkspace
      initialStreets={
        streetsResult.status === 'fulfilled' ? streetsResult.value.streets.edges.map(({ node }) => node) : []
      }
      initialCustomers={
        customersResult.status === 'fulfilled' ? customersResult.value.customers.edges.map(({ node }) => node) : []
      }
      vendors={vendorsResult.status === 'fulfilled' ? vendorsResult.value.vendors.edges.map(({ node }) => node) : []}
      totalCount={streetsResult.status === 'fulfilled' ? Number(streetsResult.value.streets.totalCount) : 0}
      initialError={errors.join(' ')}
    />
  )
}
