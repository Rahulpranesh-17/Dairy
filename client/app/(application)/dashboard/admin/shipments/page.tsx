import ShipmentDesk, { type ShipmentRow } from './ShipmentDesk'
import { getDateKey, getTodayDateKey } from '../../date-utils'
import { customerLookupOnly } from '../../crud-definitions'
import type { CrudOption } from '../../EntityCrudView'
import type { DirectoryRow } from '../../DirectoryView'
import { graphqlRequest } from '@/lib/server-data'

const shipmentSelection =
  'id orderStatus createdAt deliveredTo { id username contactNumber } deliveredBy { id username } street { id streetName } orderMilks { id milkType deliverySession orderQuantity pricePerQuantity }'

type OrderConnection = {
  orders: {
    edges: { cursor: string; node: ShipmentRow }[]
    totalCount: number
    pageInfo: { endCursor: string | null; hasNextPage: boolean }
  }
}

type CustomerConnection = Record<string, { edges: { node: DirectoryRow }[] }>

const shipmentQuery = `query ShipmentDirectory($after: String) {
  orders(first: 50, after: $after) {
    edges { cursor node { ${shipmentSelection} } }
    totalCount
    pageInfo { endCursor hasNextPage }
  }
}`

export default async function Shipment() {
  const todayDate = getTodayDateKey()
  let rows: ShipmentRow[] = []
  const summaryRows: ShipmentRow[] = []
  let totalCount = 0
  let error = ''
  const options: Record<string, CrudOption[]> = {}

  try {
    const firstPage = await graphqlRequest<OrderConnection>(shipmentQuery)
    rows = firstPage.orders.edges.map(({ node }) => node)
    totalCount = firstPage.orders.totalCount

    let page = firstPage.orders
    while (true) {
      const pageRows = page.edges.map(({ node }) => node)
      summaryRows.push(...pageRows.filter(row => getDateKey(row.createdAt) === todayDate))

      const oldestDate = getDateKey(pageRows[pageRows.length - 1]?.createdAt)
      if (!page.pageInfo.hasNextPage || !page.pageInfo.endCursor || (oldestDate && oldestDate < todayDate)) break

      page = (await graphqlRequest<OrderConnection>(shipmentQuery, { after: page.pageInfo.endCursor })).orders
    }
  } catch (requestError) {
    error = requestError instanceof Error ? requestError.message : 'Unable to load shipment records.'
  }

  const customerLookup = customerLookupOnly[0]
  try {
    const lookupResult = await graphqlRequest<CustomerConnection>(customerLookup.query)
    options[customerLookup.key] = lookupResult[customerLookup.field].edges.map(({ node }) => ({
      value: String(node.id),
      label: String(node.username ?? node.id)
    }))
  } catch (requestError) {
    if (!error) error = requestError instanceof Error ? requestError.message : 'Unable to load customers.'
  }

  return (
    <ShipmentDesk
      rows={rows}
      summaryRows={summaryRows}
      totalCount={totalCount}
      options={options}
      error={error}
    />
  )
}
