import Link from 'next/link'
import { ArrowRight, Milk, ShieldCheck, UserRound, Users } from 'lucide-react'

const roles = [
  { name: 'Administrator', value: 'admin', detail: 'Manage the complete operation', icon: ShieldCheck },
  { name: 'Customer', value: 'customer', detail: 'Your subscriptions and deliveries', icon: UserRound },
  { name: 'Vendor', value: 'vendor', detail: 'Your route and delivery work', icon: Users }
]

export default function LoginPage() {
  return (
    <main className='grid min-h-svh bg-[#f5f8f3] lg:grid-cols-[1.05fr_0.95fr]'>
      <section className='relative hidden overflow-hidden bg-[#214f3b] px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-20'>
        <div className='absolute top-20 -right-28 size-[440px] rounded-full border border-white/10' />
        <div className='absolute top-36 -right-12 size-[300px] rounded-full border border-white/10' />
        <div className='relative flex items-center gap-3'>
          <span className='grid size-11 place-items-center rounded-xl bg-[#e0efc5] text-[#214f3b]'>
            <Milk className='size-5' />
          </span>
          <span className='text-lg font-semibold'>Dairyland</span>
        </div>
        <div className='relative max-w-xl pb-12'>
          <p className='mb-5 text-xs font-semibold tracking-[0.2em] text-[#c8e1be] uppercase'>
            FROM FARM TO FRONT DOOR
          </p>
          <h1 className='font-heading text-5xl leading-[1.08] font-medium tracking-tight xl:text-6xl'>
            Fresh mornings, thoughtfully delivered.
          </h1>
          <p className='mt-6 max-w-md text-base leading-7 text-white/70'>
            Choose your workspace to continue with your Dairyland account.
          </p>
          <div className='mt-12 flex items-center gap-3 border-t border-white/15 pt-5 text-sm text-white/75'>
            <ShieldCheck className='size-4 text-[#c8e1be]' />
            Secure access for your Dairyland workspace
          </div>
        </div>
        <p className='relative text-xs text-white/45'>Dairyland delivery operations</p>
      </section>
      <section className='flex items-center justify-center px-5 py-12 sm:px-10'>
        <div className='w-full max-w-[430px]'>
          <div className='mb-10 flex items-center gap-3 lg:hidden'>
            <span className='grid size-10 place-items-center rounded-xl bg-[#28664b] text-white'>
              <Milk className='size-5' />
            </span>
            <span className='font-heading text-lg font-semibold text-[#173a2b]'>Dairyland</span>
          </div>
          <p className='text-xs font-semibold tracking-[0.16em] text-[#728478] uppercase'>WELCOME BACK</p>
          <h2 className='font-heading mt-3 text-3xl font-semibold tracking-tight text-[#20352a]'>
            Choose your workspace
          </h2>
          <p className='mt-2 text-sm leading-6 text-[#79867d]'>Sign in with the account type assigned to you.</p>
          <div className='mt-8 space-y-3'>
            {roles.map(({ name, value, detail, icon: Icon }) => (
              <Link
                key={value}
                href={`/login/${value}`}
                className='group flex min-h-20 items-center gap-4 rounded-xl border border-[#e2e9e1] bg-white p-4 transition hover:border-[#b9d0bd] hover:bg-[#fdfffc]'>
                <span className='grid size-11 shrink-0 place-items-center rounded-lg bg-[#eaf2e8] text-[#3c7853]'>
                  <Icon className='size-5' />
                </span>
                <span className='min-w-0 flex-1'>
                  <span className='block text-sm font-semibold text-[#31483a]'>{name}</span>
                  <span className='mt-1 block text-xs leading-5 text-[#849188]'>{detail}</span>
                </span>
                <ArrowRight className='size-4 shrink-0 text-[#9ba79e] transition group-hover:translate-x-0.5 group-hover:text-[#3f7656]' />
              </Link>
            ))}
          </div>
          <p className='mt-8 text-center text-xs leading-5 text-[#849087]'>
            Need access? Ask your Dairyland administrator to create an account.
          </p>
        </div>
      </section>
    </main>
  )
}
