import CustomerWorkspace, { type CustomerRecord } from './CustomerWorkspace'
import { graphqlRequest } from '@/lib/server-data'

type CustomerConnection = {
  customers: {
    edges: { node: CustomerRecord }[]
    pageInfo: { hasNextPage: boolean; endCursor: string | null }
    totalCount: string | number
  }
}

export default async function Customer() {
  let customers: CustomerRecord[] = []
  let pageInfo = { hasNextPage: false, endCursor: null as string | null }
  let totalCount = 0
  let errorMessage = ''

  try {
    const result = await graphqlRequest<CustomerConnection>(
      `query CustomersPage($first: Int, $after: String) {
      customers(first: $first, after: $after) {
        edges { node { id username contactNumber userRole accountStatus billingCycle subscriptions { id milkType deliverySession quantity status } } }
        pageInfo { hasNextPage endCursor }
        totalCount
      }
    }`,
      { first: 25, after: null }
    )
    customers = result.customers.edges.map(edge => edge.node)
    pageInfo = result.customers.pageInfo
    totalCount = Number(result.customers.totalCount)
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : 'Unable to load customers.'
  }

  return (
    <CustomerWorkspace
      initialCustomers={customers}
      pageInfo={pageInfo}
      totalCount={totalCount}
      initialError={errorMessage}
    />
  )
}
