import CustomerOrderForm from '../CustomerOrderForm'
import CustomerPageError from '../CustomerPageError'
import { getCurrentCustomer, getCustomerProducts } from '../customer-data'
import type { CustomerProduct, CustomerProfile } from '../customer-types'

export default async function CustomerOrdersPage() {
  let customer: CustomerProfile | null = null
  let products: CustomerProduct[] = []
  let errorMessage = ''

  try {
    customer = await getCurrentCustomer()
    products = await getCustomerProducts()
  } catch (requestError) {
    errorMessage = requestError instanceof Error ? requestError.message : 'Unable to load the order page.'
  }

  if (errorMessage || !customer) {
    return <CustomerPageError message={errorMessage || 'Your customer profile could not be loaded.'} />
  }

  return (
    <CustomerOrderForm
      customerId={customer.id}
      streetId={customer.streetId}
      products={products}
    />
  )
}
