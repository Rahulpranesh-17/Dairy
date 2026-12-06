import DirectoryPage, { type DirectoryDefinition } from '../../DirectoryPage'
import { vendorCrud } from '../../crud-definitions'

const definition: DirectoryDefinition = {
  title: 'Vendor network',
  eyebrow: 'DELIVERY TEAM',
  description: 'Review vendors and change account status. Manage delivery routes from the Street directory.',
  resource: 'vendor',
  field: 'vendors',
  selection: 'id username contactNumber accountStatus commissionPercentage billingCycle',
  crud: vendorCrud,
  columns: [
    { key: 'username', label: 'Vendor' },
    { key: 'contactNumber', label: 'Contact' },
    { key: 'commissionPercentage', label: 'Commission' },
    { key: 'accountStatus', label: 'Account status' }
  ],
  extraArguments: 'last'
}

export default function Vendor() {
  return <DirectoryPage definition={definition} />
}
