import CustomerPageError from '../CustomerPageError'
import CustomerSubscriptionManager from '../CustomerSubscriptionManager'
import { getCurrentCustomer, getCustomerSubscriptions } from '../customer-data'
import type { CustomerSubscription } from '../customer-types'

export default async function CustomerSubscriptionsPage() {
  let customerId = ''
  let subscriptions: CustomerSubscription[] = []
  let errorMessage = ''

  try {
    const customer = await getCurrentCustomer()
    customerId = customer.id
    subscriptions = await getCustomerSubscriptions(customer.contactNumber)
  } catch (requestError) {
    errorMessage = requestError instanceof Error ? requestError.message : 'Unable to load your subscriptions.'
  }

  if (errorMessage || !customerId) {
    return <CustomerPageError message={errorMessage || 'Your customer profile could not be loaded.'} />
  }

  return (
    <CustomerSubscriptionManager
      customerId={customerId}
      initialSubscriptions={subscriptions}
    />
  )
}
