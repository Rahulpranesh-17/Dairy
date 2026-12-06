import DirectoryPage, { type DirectoryDefinition } from '../../DirectoryPage'
import { customerVendorLookups, orderCrud } from '../../crud-definitions'

const definition: DirectoryDefinition = {
  title: 'Orders',
  eyebrow: 'DELIVERY RECORDS',
  description: 'Review customer deliveries, inspect subscribed items, and update order status.',
  resource: 'order',
  field: 'orders',
  selection:
    'id orderStatus createdAt deliveredTo { id username contactNumber } deliveredBy { id username } street { id streetName } orderMilks { id milkType deliverySession orderQuantity pricePerQuantity }',
  detailListField: 'orderMilks',
  detailColumns: [
    { key: 'milkType', label: 'Product' },
    { key: 'orderQuantity', label: 'Quantity' },
    { key: 'deliverySession', label: 'Delivery' },
    { key: 'pricePerQuantity', label: 'Unit price' }
  ],
  crud: orderCrud,
  optionQueries: customerVendorLookups,
  filters: [
    {
      key: 'status',
      label: 'Status',
      valuePath: 'orderStatus',
      options: [
        { value: 'PENDING', label: 'Pending' },
        { value: 'SHIPPED', label: 'Shipped' },
        { value: 'DELIVERED', label: 'Delivered' },
        { value: 'CANCELLED', label: 'Cancelled' }
      ]
    },
    { key: 'customer', label: 'Customer', valuePath: 'deliveredTo.id', labelPath: 'deliveredTo.username' },
    { key: 'vendor', label: 'Vendor', valuePath: 'deliveredBy.id', labelPath: 'deliveredBy.username' },
    { key: 'street', label: 'Street', valuePath: 'street.id', labelPath: 'street.streetName' }
  ],
  groupByDate: true,
  columns: [
    { key: 'serialNumber', label: 'S. No.' },
    { key: 'deliveredTo.username', label: 'Customer' },
    { key: 'street.streetName', label: 'Street' },
    { key: 'orderMilks', label: 'Items' },
    { key: 'deliveredBy.username', label: 'Vendor' },
    { key: 'orderStatus', label: 'Order status' },
    { key: 'createdAt', label: 'Created' }
  ]
}

export default function Order() {
  return <DirectoryPage definition={definition} />
}
