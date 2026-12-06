import CustomerPageError from '../CustomerPageError'
import CustomerProfileForm from '../CustomerProfileForm'
import { getCurrentCustomer } from '../customer-data'
import type { CustomerProfile } from '../customer-types'

export default async function CustomerProfilePage() {
  let customer: CustomerProfile | null = null
  let errorMessage = ''

  try {
    customer = await getCurrentCustomer()
  } catch (requestError) {
    errorMessage = requestError instanceof Error ? requestError.message : 'Unable to load your profile.'
  }

  if (errorMessage || !customer) {
    return <CustomerPageError message={errorMessage || 'Your customer profile could not be loaded.'} />
  }

  return <CustomerProfileForm initialCustomer={customer} />
}
