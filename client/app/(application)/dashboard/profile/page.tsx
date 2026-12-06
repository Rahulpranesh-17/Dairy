import { getSession } from '@/lib/server-data'
import { redirect } from 'next/navigation'

export default async function Profile() {
  const session = await getSession()
  if (session?.role === 'CUSTOMER') redirect('/dashboard/customer/profile')
  if (session?.role === 'VENDOR') redirect('/dashboard/vendor/profile')

  return (
    <div className='mx-auto max-w-[960px] px-5 py-8 md:px-8 md:py-10'>
      <p className='text-xs font-semibold tracking-[0.14em] text-[#7d8b80] uppercase'>ACCOUNT</p>
      <h2 className='font-heading mt-2 text-3xl font-semibold tracking-tight text-[#20352a]'>Your profile</h2>
      <p className='mt-2 text-sm leading-6 text-[#7a887e]'>Account details associated with this Dairyland session.</p>
      <section className='mt-7 max-w-2xl rounded-xl border border-[#e7ece6] bg-white p-5 sm:p-7'>
        <div className='grid size-14 place-items-center rounded-full bg-[#e8f1e5] text-lg font-semibold text-[#3c7853]'>
          {(session?.role ?? 'A').slice(0, 1)}
        </div>
        <dl className='mt-6 divide-y divide-[#edf0ec]'>
          <div className='flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between'>
            <dt className='text-xs text-[#819087]'>Contact number</dt>
            <dd className='text-sm font-medium text-[#34483a] tabular-nums'>
              {session?.contactNumber ?? 'Preview session'}
            </dd>
          </div>
          <div className='flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between'>
            <dt className='text-xs text-[#819087]'>Role</dt>
            <dd className='text-sm font-medium text-[#34483a]'>{session?.role ?? 'ADMIN'}</dd>
          </div>
          <div className='flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between'>
            <dt className='text-xs text-[#819087]'>Session</dt>
            <dd className='text-sm font-medium text-[#34483a]'>{session ? 'Signed in' : 'Workspace preview'}</dd>
          </div>
        </dl>
        {!session && (
          <p className='mt-4 rounded-lg bg-[#f5f8f3] px-4 py-3 text-xs leading-5 text-[#728176]'>
            Sign in to see the contact number and role from your access token.
          </p>
        )}
      </section>
    </div>
  )
}
