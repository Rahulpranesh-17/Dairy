import DirectoryView, { type DirectoryRow } from '../../DirectoryView'
import CustomerPageError from '../CustomerPageError'
import { getCurrentCustomer, getCustomerProducts } from '../customer-data'

export default async function CustomerProductsPage() {
  let rows: DirectoryRow[] = []
  let errorMessage = ''

  try {
    await getCurrentCustomer()
    rows = await getCustomerProducts()
  } catch (requestError) {
    errorMessage = requestError instanceof Error ? requestError.message : 'Unable to load available products.'
  }

  if (errorMessage) return <CustomerPageError message={errorMessage} />

  return (
    <DirectoryView
      title='Available products'
      eyebrow='CUSTOMER WORKSPACE'
      description='Browse the products and prices currently available for orders.'
      resource='milk'
      totalCount={rows.length}
      rows={rows}
      columns={[
        { key: 'milkType', label: 'Product' },
        { key: 'pricePerQuantity', label: 'Price per unit' }
      ]}
    />
  )
}
