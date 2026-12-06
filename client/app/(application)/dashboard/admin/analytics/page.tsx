import Link from 'next/link'
import { ArrowUpRight, ClipboardList, Receipt, Users } from 'lucide-react'
import { graphqlRequest } from '@/lib/server-data'

type AnalyticsSummary = {
  customers: { totalCount: string | number }
  orders: { totalCount: string | number }
  invoices: { totalCount: string | number }
}

export default async function Analytics() {
  let summary: AnalyticsSummary | null = null
  let error = ''

  try {
    summary = await graphqlRequest<AnalyticsSummary>(`query AnalyticsSummary {
      customers(first: 1) { totalCount }
      orders(first: 1) { totalCount }
      invoices(first: 1) { totalCount }
    }`)
  } catch (requestError) {
    error = requestError instanceof Error ? requestError.message : 'Analytics are unavailable.'
  }

  const reports = [
    {
      title: 'Customer base',
      count: summary?.customers.totalCount,
      label: 'registered customers',
      href: '/dashboard/admin/customers',
      icon: Users
    },
    {
      title: 'Delivery volume',
      count: summary?.orders.totalCount,
      label: 'recorded orders',
      href: '/dashboard/admin/orders',
      icon: ClipboardList
    },
    {
      title: 'Billing activity',
      count: summary?.invoices.totalCount,
      label: 'generated invoices',
      href: '/dashboard/admin/invoices',
      icon: Receipt
    }
  ]

  return (
    <div className='mx-auto max-w-[1440px] px-5 py-8 md:px-8 md:py-10'>
      <div>
        <p className='text-xs font-semibold tracking-[0.14em] text-[#7d8b80] uppercase'>OPERATIONS PULSE</p>
        <h2 className='font-heading mt-2 text-3xl font-semibold tracking-tight text-[#20352a]'>
          See the shape of your day.
        </h2>
        <p className='mt-2 max-w-2xl text-sm leading-6 text-[#7a887e]'>
          A clear view of the records moving through your delivery and billing workflows.
        </p>
      </div>
      {error && (
        <p
          role='status'
          className='mt-6 rounded-lg border border-[#eadfc8] bg-[#fffaf0] px-4 py-3 text-sm text-[#866d43]'>
          Live analytics could not connect: {error}
        </p>
      )}
      <div className='mt-7 grid gap-4 lg:grid-cols-3'>
        {reports.map(({ title, count, label, href, icon: Icon }) => (
          <Link
            key={title}
            href={href}
            className='group rounded-xl border border-[#e7ece6] bg-white p-5 transition hover:border-[#bfd3c1]'>
            <div className='flex items-center justify-between'>
              <span className='grid size-10 place-items-center rounded-lg bg-[#eaf2e8] text-[#3c7853]'>
                <Icon className='size-[18px]' />
              </span>
              <ArrowUpRight className='size-4 text-[#9aa69c] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#3f7656]' />
            </div>
            <p className='mt-5 text-sm font-medium text-[#68776d]'>{title}</p>
            <p className='font-heading mt-1 text-3xl font-semibold text-[#263a2f] tabular-nums'>{count ?? '--'}</p>
            <p className='mt-1 text-xs text-[#89958c]'>{label}</p>
          </Link>
        ))}
      </div>
      <section className='mt-6 rounded-xl border border-[#e7ece6] bg-[#f7faf6] p-5 sm:p-6'>
        <p className='text-sm font-semibold text-[#344a3a]'>More detailed reporting</p>
        <p className='mt-2 max-w-3xl text-sm leading-6 text-[#78877c]'>
          The current API provides searchable record lists but no aggregate endpoints for revenue trends, delivery
          completion rates or period comparisons. Those reports need backend aggregate queries before they can be
          calculated accurately.
        </p>
      </section>
    </div>
  )
}
