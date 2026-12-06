import EntityCrudView, { type CrudConfig } from '../../EntityCrudView'
import type { DirectoryRow } from '../../DirectoryView'
import { getAssignedVendorOrders, toVendorOrderRow } from '../orders-data'
import VendorPageError from '../VendorPageError'

const shipmentCrud: CrudConfig = {
  note: 'Mark an order delivered to move it to the Delivered page.',
  statusMutation: {
    document:
      'mutation UpdateShipmentStatus($id: ID!, $status: OrderStatus!) { updateOrderStatus(id: $id, status: $status) { id orderStatus } }',
    resultKey: 'updateOrderStatus',
    variables: {
      id: { kind: 'record', path: 'id' },
      status: { kind: 'field', field: 'status' }
    },
    fieldPath: 'orderStatus',
    inputField: 'status',
    removeOnStatusValues: ['DELIVERED'],
    displayInColumn: true,
    options: [
      { value: 'PENDING', label: 'Pending' },
      { value: 'SHIPPED', label: 'Shipped' },
      { value: 'DELIVERED', label: 'Delivered' },
      { value: 'CANCELLED', label: 'Cancelled' }
    ]
  }
}

export default async function VendorShipmentsPage() {
  let rows: DirectoryRow[] = []
  let totalCount = 0
  let errorMessage = ''

  try {
    const orders = await getAssignedVendorOrders()
    rows = orders
      .filter(order => order.orderStatus !== 'INVOICED' && order.orderStatus !== 'DELIVERED')
      .map(toVendorOrderRow)
    totalCount = rows.length
  } catch (requestError) {
    errorMessage = requestError instanceof Error ? requestError.message : 'Unable to load your shipments.'
  }

  if (errorMessage) return <VendorPageError message={errorMessage} />

  return (
    <EntityCrudView
      title='Assigned shipments'
      eyebrow='VENDOR WORKSPACE'
      description='View your open deliveries and update their status.'
      resource='shipment'
      rows={rows}
      totalCount={totalCount}
      columns={[
        { key: 'orderReference', label: 'Order' },
        { key: 'customerName', label: 'Customer' },
        { key: 'streetName', label: 'Delivery street' },
        { key: 'items', label: 'Items' },
        { key: 'orderStatus', label: 'Status' },
        { key: 'createdAt', label: 'Order date' }
      ]}
      crud={shipmentCrud}
    />
  )
}
