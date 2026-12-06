import VendorProfileForm from './VendorProfileForm'
import VendorPageError from '../VendorPageError'
import { getCurrentVendor } from '../vendor-data'

export default async function VendorProfilePage() {
  let vendor = null
  let errorMessage = ''

  try {
    vendor = await getCurrentVendor()
  } catch (requestError) {
    errorMessage = requestError instanceof Error ? requestError.message : 'Unable to load your profile.'
  }

  if (!vendor) return <VendorPageError message={errorMessage || 'Unable to load your profile.'} />
  return <VendorProfileForm vendor={vendor} />
}
