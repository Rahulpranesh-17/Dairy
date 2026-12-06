import DirectoryPage, { type DirectoryDefinition } from '../../DirectoryPage'
import { customerVendorLookups, invoiceCrud } from '../../crud-definitions'

const definition: DirectoryDefinition = {
  title: 'Invoices',
  eyebrow: 'BILLING DESK',
  description: 'Review customer and vendor balances across generated billing periods.',
  resource: 'invoice',
  field: 'invoices',
  selection:
    'id userRole user { ... on Customer { id username } ... on Vendor { id username } } amountToPay amountPaid totalAmount paymentStatus fromDate toDate',
  crud: invoiceCrud,
  optionQueries: customerVendorLookups,
  columns: [
    { key: 'user.username', label: 'Account' },
    { key: 'userRole', label: 'Role' },
    { key: 'totalAmount', label: 'Total' },
    { key: 'amountPaid', label: 'Paid' },
    { key: 'amountToPay', label: 'Pending', zeroValue: 'No pending' },
    { key: 'paymentStatus', label: 'Payment status' },
    { key: 'fromDate', label: 'From' },
    { key: 'toDate', label: 'To' }
  ]
}

export default function Invoice() {
  return <DirectoryPage definition={definition} />
}
