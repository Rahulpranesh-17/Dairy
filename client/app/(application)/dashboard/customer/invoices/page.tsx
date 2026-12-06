import DirectoryView, { type DirectoryRow } from '../../DirectoryView'
import CustomerPageError from '../CustomerPageError'
import { getCurrentCustomer, getCustomerInvoices } from '../customer-data'

export default async function CustomerInvoicesPage() {
  let rows: DirectoryRow[] = []
  let errorMessage = ''

  try {
    const customer = await getCurrentCustomer()
    rows = await getCustomerInvoices(customer.id)
  } catch (requestError) {
    errorMessage = requestError instanceof Error ? requestError.message : 'Unable to load your invoices.'
  }

  if (errorMessage) return <CustomerPageError message={errorMessage} />

  return (
    <DirectoryView
      title='My invoices'
      eyebrow='CUSTOMER WORKSPACE'
      description='Review billing periods, payments and remaining balances. Invoice records are read-only.'
      resource='invoice'
      totalCount={rows.length}
      rows={rows}
      columns={[
        { key: 'fromDate', label: 'From' },
        { key: 'toDate', label: 'To' },
        { key: 'totalAmount', label: 'Total' },
        { key: 'amountPaid', label: 'Paid' },
        { key: 'amountToPay', label: 'Due' },
        { key: 'paymentStatus', label: 'Payment status' }
      ]}
    />
  )
}
