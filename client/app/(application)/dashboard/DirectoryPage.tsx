import DirectoryView, { type DirectoryColumn, type DirectoryRow } from './DirectoryView'
import EntityCrudView, { type CrudConfig, type CrudOption, type DirectoryFilter } from './EntityCrudView'
import { graphqlRequest } from '@/lib/server-data'

export type DirectoryDefinition = {
  title: string
  eyebrow: string
  description: string
  resource: 'admin' | 'customer' | 'milk' | 'order' | 'shipment' | 'subscription' | 'invoice' | 'vendor'
  field: string
  selection: string
  columns: DirectoryColumn[]
  detailListField?: string
  detailColumns?: DirectoryColumn[]
  filters?: DirectoryFilter[]
  extraArguments?: string
  groupByDate?: boolean
  crud?: CrudConfig
  optionQueries?: { key: string; query: string; field: string; labelField: string; last?: boolean }[]
  subscriptionDirectory?: boolean
}

type ConnectionResult = Record<string, { edges: { node: DirectoryRow }[]; totalCount: string | number }>

export default async function DirectoryPage({ definition }: { definition: DirectoryDefinition }) {
  let rows: DirectoryRow[] = []
  let totalCount = 0
  let error = ''
  const options: Record<string, CrudOption[]> = {}

  try {
    if (definition.subscriptionDirectory) {
      const result = await graphqlRequest<{
        subscriptions: { edges: { node: DirectoryRow }[]; totalCount: string | number }
      }>(`query SubscriptionDirectory {
        subscriptions(first: 100) { edges { node { id customer { id username } milkType deliverySession quantity status createdAt updatedAt } } totalCount }
      }`)
      rows = result.subscriptions.edges.map(({ node }) => node)
      totalCount = Number(result.subscriptions.totalCount)
    } else {
      const query = `query Directory($first: Int${definition.extraArguments ? ', $last: Int!' : ''}) {
        ${definition.field}(first: $first${definition.extraArguments ? ', last: $last' : ''}) {
          edges { node { ${definition.selection} } }
          totalCount
        }
      }`
      const result = await graphqlRequest<ConnectionResult>(
        query,
        definition.extraArguments ? { first: 50, last: 50 } : { first: 50 }
      )
      const connection = result[definition.field]
      rows = connection.edges.map(edge => edge.node)
      totalCount = Number(connection.totalCount)
    }
  } catch (requestError) {
    error = requestError instanceof Error ? requestError.message : 'Unable to load records.'
  }

  for (const lookup of definition.optionQueries ?? []) {
    try {
      const lookupResult = await graphqlRequest<Record<string, { edges: { node: DirectoryRow }[] }>>(lookup.query)
      options[lookup.key] = lookupResult[lookup.field].edges.map(({ node }) => ({
        value: String(node.id),
        label: String(node[lookup.labelField] ?? node.id)
      }))
    } catch (requestError) {
      if (!error) error = requestError instanceof Error ? requestError.message : `Unable to load ${lookup.key}.`
    }
  }

  if (definition.crud) {
    return (
      <EntityCrudView
        key={
          definition.subscriptionDirectory
            ? rows.map(row => `${String(row.id ?? '')}:${String(row.updatedAt ?? '')}`).join('|')
            : undefined
        }
        {...definition}
        rows={rows}
        totalCount={totalCount}
        error={error}
        crud={definition.crud}
        options={options}
      />
    )
  }

  return (
    <DirectoryView
      {...definition}
      rows={rows}
      totalCount={totalCount}
      error={error}
    />
  )
}
