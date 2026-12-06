import { MapPin, Phone } from 'lucide-react'
import CustomerPageError from '../CustomerPageError'
import { getCurrentCustomer, getCustomerStreet } from '../customer-data'
import type { CustomerStreet } from '../customer-types'

export default async function CustomerVendorPage() {
  let street: CustomerStreet = null
  let errorMessage = ''

  try {
    const customer = await getCurrentCustomer()
    street = await getCustomerStreet(customer.streetId)
  } catch (requestError) {
    errorMessage = requestError instanceof Error ? requestError.message : 'Unable to load your delivery vendor.'
  }

  if (errorMessage) return <CustomerPageError message={errorMessage} />

  return (
    <div className='mx-auto max-w-4xl px-5 py-8 md:px-8 md:py-10'>
      <p className='text-xs font-semibold tracking-[0.14em] text-[#7d8b80] uppercase'>CUSTOMER WORKSPACE</p>
      <h1 className='font-heading mt-2 text-3xl font-semibold tracking-tight text-[#20352a]'>My delivery vendor</h1>
      <p className='mt-2 text-sm leading-6 text-[#7a887e]'>Your assigned route and delivery contact.</p>

      <section className='mt-7 rounded-2xl border border-[#e7ece6] bg-white p-6 shadow-sm sm:p-8'>
        <div className='grid size-12 place-items-center rounded-xl bg-[#eaf2e8] text-[#3c7853]'>
          <MapPin className='size-5' />
        </div>
        <h2 className='font-heading mt-5 text-xl font-semibold text-[#263b2f]'>Delivery route</h2>
        <dl className='mt-5 grid gap-5 sm:grid-cols-2'>
          <div>
            <dt className='text-xs text-[#829087]'>Street</dt>
            <dd className='mt-1 text-sm font-medium text-[#34483a]'>{street?.streetName ?? 'Not assigned'}</dd>
          </div>
          <div>
            <dt className='text-xs text-[#829087]'>Vendor</dt>
            <dd className='mt-1 text-sm font-medium text-[#34483a]'>{street?.vendor?.username ?? 'Not assigned'}</dd>
          </div>
          <div>
            <dt className='text-xs text-[#829087]'>Contact</dt>
            <dd className='mt-1 text-sm font-medium text-[#34483a]'>
              {street?.vendor?.contactNumber ? (
                <a
                  href={`tel:${street.vendor.contactNumber}`}
                  className='inline-flex items-center gap-2 text-[#3c7853] hover:underline'>
                  <Phone className='size-3.5' />
                  {street.vendor.contactNumber}
                </a>
              ) : (
                'Not available'
              )}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  )
}
