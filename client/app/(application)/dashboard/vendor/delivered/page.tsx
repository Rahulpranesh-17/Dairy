import DirectoryView, { type DirectoryRow } from '../../DirectoryView'
import VendorPageError from '../VendorPageError'
import { getAssignedVendorOrders, toVendorOrderRow } from '../orders-data'

export default async function VendorDeliveredPage() {
  let rows: DirectoryRow[] = []
  let errorMessage = ''

  try {
    const orders = await getAssignedVendorOrders()
    rows = orders
      .filter(order => order.orderStatus === 'INVOICED' || order.orderStatus === 'DELIVERED')
      .map(toVendorOrderRow)
  } catch (requestError) {
    errorMessage = requestError instanceof Error ? requestError.message : 'Unable to load delivered orders.'
  }

  if (errorMessage) return <VendorPageError message={errorMessage} />

  return (
    <DirectoryView
      title='Delivered'
      eyebrow='VENDOR WORKSPACE'
      description='Orders you have completed.'
      resource='shipment'
      totalCount={rows.length}
      rows={rows}
      columns={[
        { key: 'orderReference', label: 'Order' },
        { key: 'customerName', label: 'Customer' },
        { key: 'streetName', label: 'Delivery street' },
        { key: 'items', label: 'Items' },
        { key: 'orderStatus', label: 'Status' },
        { key: 'createdAt', label: 'Order date' }
      ]}
    />
  )
}
