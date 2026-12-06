import DirectoryPage, { type DirectoryDefinition } from '../../DirectoryPage'
import { milkCrud } from '../../crud-definitions'

const definition: DirectoryDefinition = {
  title: 'Milk & pricing',
  eyebrow: 'PRODUCT CATALOG',
  description: 'Review the price list used when subscriptions and delivery orders are prepared.',
  resource: 'milk',
  field: 'adminMilks',
  selection: 'id milkType pricePerQuantity',
  crud: milkCrud,
  columns: [
    { key: 'milkType', label: 'Milk type' },
    { key: 'pricePerQuantity', label: 'Price per quantity' }
  ]
}

export default function Milk() {
  return <DirectoryPage definition={definition} />
}
