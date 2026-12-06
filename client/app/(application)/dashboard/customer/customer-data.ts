import 'server-only'
import { redirect } from 'next/navigation'
import { getSession, graphqlRequest } from '@/lib/server-data'
import type {
  CustomerInvoice,
  CustomerOrder,
  CustomerProduct,
  CustomerProfile,
  CustomerStreet,
  CustomerSubscription
} from './customer-types'

type Connection<T> = { edges: { node: T }[] }

export async function getCurrentCustomer(): Promise<CustomerProfile> {
  const session = await getSession()
  if (!session) redirect('/login/customer')
  if (session.role !== 'CUSTOMER') redirect(session.role === 'ADMIN' ? '/dashboard/admin' : '/dashboard/vendor')

  const result = await graphqlRequest<{ customerByContactNumber: CustomerProfile | null }>(
    `query MyCustomer($contactNumber: String!) {
      customerByContactNumber(contactNumber: $contactNumber) {
        id username contactNumber userRole accountStatus billingCycle streetId
      }
    }`,
    { contactNumber: session.contactNumber }
  )

  if (!result.customerByContactNumber) throw new Error('Your customer profile could not be found.')
  return result.customerByContactNumber
}

export async function getCustomerProducts(): Promise<CustomerProduct[]> {
  const result = await graphqlRequest<{ adminMilks: Connection<CustomerProduct> }>(
    `query AvailableProducts {
      adminMilks(first: 100) { edges { node { id milkType pricePerQuantity } } }
    }`
  )
  return result.adminMilks.edges.map(({ node }) => node)
}

export async function getCustomerOrders(customerId: string): Promise<CustomerOrder[]> {
  const result = await graphqlRequest<{ orders: Connection<CustomerOrder> }>(
    `query MyOrders($filter: [Map]) {
      orders(first: 100, filter: $filter) {
        edges { node {
          id orderStatus createdAt deliveredBy { username contactNumber }
          orderMilks { milkType deliverySession orderQuantity }
        } }
      }
    }`,
    { filter: [{ key: 'deliveredTo', value: customerId }] }
  )
  return result.orders.edges.map(({ node }) => node)
}

export async function getCustomerInvoices(customerId: string): Promise<CustomerInvoice[]> {
  const result = await graphqlRequest<{ invoices: Connection<CustomerInvoice> }>(
    `query MyInvoices($filter: [Map]) {
      invoices(first: 100, filter: $filter) {
        edges { node { id totalAmount amountPaid amountToPay paymentStatus fromDate toDate } }
      }
    }`,
    { filter: [{ key: 'userId', value: customerId }] }
  )
  return result.invoices.edges.map(({ node }) => node)
}

export async function getCustomerStreet(streetId: string | null): Promise<CustomerStreet> {
  if (!streetId) return null

  const result = await graphqlRequest<{ streets: Connection<NonNullable<CustomerStreet>> }>(
    `query MyDeliveryRoute($filter: [Map]) {
      streets(first: 1, last: 1, filter: $filter) {
        edges { node { streetName vendor { username contactNumber } } }
      }
    }`,
    { filter: [{ key: 'id', value: streetId }] }
  )
  return result.streets.edges[0]?.node ?? null
}

export async function getCustomerSubscriptions(contactNumber: string): Promise<CustomerSubscription[]> {
  const result = await graphqlRequest<{
    customerByContactNumber: { subscriptions: CustomerSubscription[] } | null
  }>(
    `query MySubscriptions($contactNumber: String!) {
      customerByContactNumber(contactNumber: $contactNumber) {
        subscriptions { id milkType deliverySession quantity status }
      }
    }`,
    { contactNumber }
  )
  if (!result.customerByContactNumber) throw new Error('Your customer profile could not be found.')
  return result.customerByContactNumber.subscriptions
}
