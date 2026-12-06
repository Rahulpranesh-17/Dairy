import DirectoryView, { type DirectoryRow } from '../../DirectoryView'
import VendorPageError from '../VendorPageError'
import { getCurrentVendor } from '../vendor-data'
import { graphqlRequest } from '@/lib/server-data'

type Connection<T> = { edges: { node: T }[]; totalCount: string | number }

export default async function VendorInvoicesPage() {
  let rows: DirectoryRow[] = []
  let totalCount = 0
  let errorMessage = ''

  try {
    const vendor = await getCurrentVendor()
    const result = await graphqlRequest<{ invoices: Connection<DirectoryRow> }>(
      `query VendorInvoices($filter: [Map]) {
        invoices(first: 100, filter: $filter) {
          edges { node {
            id userRole user { ... on Vendor { id username } }
            totalAmount amountPaid amountToPay paymentStatus fromDate toDate
          } }
          totalCount
        }
      }`,
      { filter: [{ key: 'userId', value: vendor.id }] }
    )
    rows = result.invoices.edges.map(({ node }) => node)
    totalCount = Number(result.invoices.totalCount)
  } catch (requestError) {
    errorMessage = requestError instanceof Error ? requestError.message : 'Unable to load your invoices.'
  }

  if (errorMessage) return <VendorPageError message={errorMessage} />

  return (
    <DirectoryView
      title='My invoices'
      eyebrow='VENDOR WORKSPACE'
      description='Review your invoice balances. Invoice records are read-only.'
      resource='invoice'
      totalCount={totalCount}
      rows={rows}
      columns={[
        { key: 'user.username', label: 'Account' },
        { key: 'totalAmount', label: 'Total' },
        { key: 'amountPaid', label: 'Paid' },
        { key: 'amountToPay', label: 'Due' },
        { key: 'paymentStatus', label: 'Payment status' },
        { key: 'fromDate', label: 'From' },
        { key: 'toDate', label: 'To' }
      ]}
    />
  )
}
