import DirectoryPage, { type DirectoryDefinition } from '../../DirectoryPage'
import { customerLookupOnly, subscriptionCrud } from '../../crud-definitions'

const definition: DirectoryDefinition = {
  title: 'Subscriptions',
  eyebrow: 'RECURRING DELIVERIES',
  description: 'Review each customer’s milk preferences and delivery sessions.',
  resource: 'subscription',
  field: 'subscriptions',
  selection: 'id customer { id username } milkType deliverySession quantity status createdAt updatedAt',
  subscriptionDirectory: true,
  crud: subscriptionCrud,
  optionQueries: customerLookupOnly,
  columns: [
    { key: 'customer.username', label: 'Customer link' },
    { key: 'milkType', label: 'Milk type' },
    { key: 'deliverySession', label: 'Delivery session' },
    { key: 'quantity', label: 'Quantity' },
    { key: 'status', label: 'Status' },
    { key: 'createdAt', label: 'Created' }
  ]
}

export default function Subscription() {
  return <DirectoryPage definition={definition} />
}
