import type { DirectoryRow } from '../DirectoryView'
import { getCurrentVendor } from './vendor-data'
import { graphqlRequest } from '@/lib/server-data'

export type VendorOrder = {
  id: string
  orderStatus: string
  createdAt: string
  deliveredTo: { username: string } | null
  street: { streetName: string } | null
  orderMilks: { milkType: string; deliverySession: string; orderQuantity: string | number }[]
}

type Connection<T> = { edges: { node: T }[] }

export async function getAssignedVendorOrders(): Promise<VendorOrder[]> {
  const vendor = await getCurrentVendor()
  const result = await graphqlRequest<{ orders: Connection<VendorOrder> }>(
    `query AssignedShipments($filter: [Map]) {
      orders(first: 100, filter: $filter) {
        edges { node {
          id orderStatus createdAt deliveredTo { username }
          street { streetName }
          orderMilks { milkType deliverySession orderQuantity }
        } }
      }
    }`,
    { filter: [{ key: 'deliveredBy', value: vendor.id }] }
  )

  return result.orders.edges.map(({ node }) => node)
}

export function toVendorOrderRow(order: VendorOrder): DirectoryRow {
  const items = order.orderMilks
    .map(
      item =>
        `${item.orderQuantity} x ${item.milkType.replaceAll('_', ' ').toLowerCase()} (${item.deliverySession.toLowerCase()})`
    )
    .join(', ')

  return {
    id: order.id,
    orderReference: `#${order.id.slice(0, 8)}`,
    customerName: order.deliveredTo?.username ?? 'Customer unavailable',
    streetName: order.street?.streetName ?? 'Not assigned',
    items: items || '--',
    orderStatus: order.orderStatus === 'INVOICED' ? 'DELIVERED' : order.orderStatus,
    createdAt: order.createdAt
  }
}
