import { getDateKey, getTodayDateKey } from '../../date-utils'
import type { DirectoryRow } from '../../DirectoryView'
import EntityCrudView, { type CrudOption } from '../../EntityCrudView'
import { shipmentCrud } from '../../crud-definitions'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

export type ShipmentRow = DirectoryRow & {
  id: string
  orderStatus: string
  createdAt: string
  deliveredBy: { id: string; username: string } | null
  deliveredTo: { id: string; username: string; contactNumber: string | null } | null
  street: { id: string; streetName: string } | null
  orderMilks: { milkType: string; orderQuantity: string | number }[]
}

type VendorTotals = {
  id: string
  name: string
  orderCount: number
  litresTaken: number
  litresReturned: number
}

function getLitres(order: ShipmentRow) {
  return order.orderMilks.reduce((total, item) => total + Number(item.orderQuantity), 0)
}

export default function ShipmentDesk({
  rows,
  summaryRows,
  totalCount,
  options,
  error
}: {
  rows: ShipmentRow[]
  summaryRows: ShipmentRow[]
  totalCount: number
  options: Record<string, CrudOption[]>
  error: string
}) {
  const todayDate = getTodayDateKey()
  const totalsByVendor = new Map<string, VendorTotals>()

  for (const order of summaryRows) {
    if (getDateKey(order.createdAt) !== todayDate) continue

    const vendorId = order.deliveredBy?.id ?? 'unassigned'
    const vendorName = order.deliveredBy?.username ?? 'Unassigned vendor'
    const vendorTotals = totalsByVendor.get(vendorId) ?? {
      id: vendorId,
      name: vendorName,
      orderCount: 0,
      litresTaken: 0,
      litresReturned: 0
    }
    const litres = getLitres(order)

    vendorTotals.orderCount += 1
    if (['SHIPPED', 'DELIVERED', 'INVOICED'].includes(order.orderStatus)) vendorTotals.litresTaken += litres
    if (order.orderStatus === 'CANCELLED') vendorTotals.litresReturned += litres
    totalsByVendor.set(vendorId, vendorTotals)
  }

  const vendorTotals = [...totalsByVendor.values()].sort((first, second) => first.name.localeCompare(second.name))
  const totalLitresTaken = vendorTotals.reduce((total, vendor) => total + vendor.litresTaken, 0)
  const totalLitresReturned = vendorTotals.reduce((total, vendor) => total + vendor.litresReturned, 0)

  return (
    <div className='mx-auto max-w-[1440px] space-y-5 px-5 py-8 md:px-8 md:py-10'>
      <header>
        <p className='text-xs font-semibold tracking-[0.14em] text-[#7d8b80] uppercase'>ROUTE PROGRESS</p>
        <h1 className='font-heading mt-2 text-3xl font-semibold tracking-tight text-[#20352a]'>Shipment desk</h1>
        <p className='mt-2 max-w-2xl text-sm leading-6 text-[#7a887e]'>
          Review today’s order quantities by vendor. Cancelled orders count as full returns; partial returns are not
          tracked.
        </p>
      </header>

      {error && (
        <p
          role='alert'
          className='rounded-xl border border-[#f1d7cd] bg-[#fff6f2] px-4 py-3 text-sm text-[#a34f39]'>
          {error}
        </p>
      )}

      {!error && (
        <section className='grid gap-3 sm:grid-cols-2'>
          <article className='rounded-xl border border-[#e7ece6] bg-white p-5'>
            <p className='text-xs text-[#829087]'>Litres taken today</p>
            <p className='mt-1 text-2xl font-semibold text-[#263a2f] tabular-nums'>
              {totalLitresTaken.toLocaleString('en-IN', { maximumFractionDigits: 2 })} L
            </p>
          </article>
          <article className='rounded-xl border border-[#e7ece6] bg-white p-5'>
            <p className='text-xs text-[#829087]'>Litres returned today</p>
            <p className='mt-1 text-2xl font-semibold text-[#a34f39] tabular-nums'>
              {totalLitresReturned.toLocaleString('en-IN', { maximumFractionDigits: 2 })} L
            </p>
            <p className='mt-1 text-xs text-[#89958c]'>Based on cancelled orders</p>
          </article>
        </section>
      )}

      {!error && (
        <section className='overflow-hidden rounded-xl border border-[#e7ece6] bg-white'>
          <div className='border-b border-[#edf0ec] px-5 py-4'>
            <h2 className='font-semibold text-[#34483a]'>Today by vendor</h2>
          </div>
          <div className='overflow-x-auto'>
            <Table>
              <TableHeader className='bg-[#fafbf9]'>
                <TableRow className='border-[#edf0ec] hover:bg-transparent'>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Orders</TableHead>
                  <TableHead>Litres taken</TableHead>
                  <TableHead>Litres returned</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vendorTotals.map(vendor => (
                  <TableRow
                    key={vendor.id}
                    className='border-[#f0f2ef]'>
                    <TableCell className='font-medium text-[#43564a]'>{vendor.name}</TableCell>
                    <TableCell>{vendor.orderCount}</TableCell>
                    <TableCell>{vendor.litresTaken.toLocaleString('en-IN', { maximumFractionDigits: 2 })} L</TableCell>
                    <TableCell>
                      {vendor.litresReturned.toLocaleString('en-IN', { maximumFractionDigits: 2 })} L
                    </TableCell>
                  </TableRow>
                ))}
                {!vendorTotals.length && (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className='h-24 text-center text-sm text-[#869188]'>
                      No orders recorded today.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </section>
      )}

      <EntityCrudView
        title='All shipments'
        eyebrow='SHIPMENT RECORDS'
        description='Update shipment status and inspect the items in each order.'
        resource='shipment'
        rows={rows}
        totalCount={totalCount}
        error={error}
        columns={[
          { key: 'serialNumber', label: 'S. No.' },
          { key: 'deliveredTo.username', label: 'Customer' },
          { key: 'street.streetName', label: 'Street' },
          { key: 'orderMilks', label: 'Items' },
          { key: 'deliveredBy.username', label: 'Vendor' },
          { key: 'orderStatus', label: 'Delivery status' },
          { key: 'createdAt', label: 'Order date' }
        ]}
        detailListField='orderMilks'
        detailColumns={[
          { key: 'milkType', label: 'Product' },
          { key: 'orderQuantity', label: 'Quantity (L)' }
        ]}
        crud={shipmentCrud}
        options={options}
      />
    </div>
  )
}
