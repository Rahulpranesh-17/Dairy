import DirectoryView, { type DirectoryRow } from '../../DirectoryView'
import CustomerPageError from '../CustomerPageError'
import { getCurrentCustomer, getCustomerOrders } from '../customer-data'

export default async function CustomerDeliveriesPage() {
  let rows: DirectoryRow[] = []
  let errorMessage = ''

  try {
    const customer = await getCurrentCustomer()
    const orders = await getCustomerOrders(customer.id)
    rows = orders.map(order => ({
      id: order.id,
      orderReference: `#${order.id.slice(0, 8)}`,
      createdAt: order.createdAt,
      items: order.orderMilks
        .map(
          item =>
            `${item.milkType.replaceAll('_', ' ').toLowerCase()} × ${item.orderQuantity} (${item.deliverySession.toLowerCase()})`
        )
        .join(', '),
      vendorName: order.deliveredBy?.username ?? 'Not assigned',
      vendorContact: order.deliveredBy?.contactNumber ?? '--',
      orderStatus: order.orderStatus === 'INVOICED' ? 'DELIVERED' : order.orderStatus
    }))
  } catch (requestError) {
    errorMessage = requestError instanceof Error ? requestError.message : 'Unable to load your delivery status.'
  }

  if (errorMessage) return <CustomerPageError message={errorMessage} />

  return (
    <DirectoryView
      title='My deliveries'
      eyebrow='CUSTOMER WORKSPACE'
      description='Follow order status and see who is assigned to deliver each order.'
      resource='order'
      totalCount={rows.length}
      rows={rows}
      columns={[
        { key: 'orderReference', label: 'Order' },
        { key: 'createdAt', label: 'Order date' },
        { key: 'items', label: 'Items' },
        { key: 'vendorName', label: 'Delivery vendor' },
        { key: 'vendorContact', label: 'Vendor contact' },
        { key: 'orderStatus', label: 'Status' }
      ]}
    />
  )
}
