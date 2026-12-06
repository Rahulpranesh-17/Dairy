import DirectoryPage, { type DirectoryDefinition } from '../DirectoryPage'
import { adminCrud } from '../crud-definitions'

const definition: DirectoryDefinition = {
  title: 'Administrator access',
  eyebrow: 'TEAM DIRECTORY',
  description: 'Review the administrators who can manage Dairyland operations.',
  resource: 'admin',
  field: 'admins',
  selection: 'id username contactNumber userRole accountStatus',
  crud: adminCrud,
  columns: [
    { key: 'username', label: 'Administrator' },
    { key: 'contactNumber', label: 'Contact' },
    { key: 'accountStatus', label: 'Account status' }
  ]
}

export default function Admin() {
  return <DirectoryPage definition={definition} />
}
