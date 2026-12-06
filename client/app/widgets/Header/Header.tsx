'use client'

import { usePathname, useRouter } from 'next/navigation'
import { Bell, ChevronDown, LogOut, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SidebarTrigger } from '@/components/ui/sidebar'

const titles: Record<string, string> = {
  '/dashboard': 'Overview',
  '/dashboard/admin/analytics': 'Analytics',
  '/dashboard/admin': 'Administrators',
  '/dashboard/admin/customers': 'Customers',
  '/dashboard/admin/milk': 'Milk prices',
  '/dashboard/admin/orders': 'Orders',
  '/dashboard/admin/shipments': 'Shipments',
  '/dashboard/admin/subscriptions': 'Subscriptions',
  '/dashboard/admin/invoices': 'Invoices',
  '/dashboard/admin/vendors': 'Vendors',
  '/dashboard/admin/streets': 'Streets',
  '/dashboard/customer': 'Customer workspace',
  '/dashboard/customer/orders': 'Place an order',
  '/dashboard/customer/deliveries': 'My deliveries',
  '/dashboard/customer/subscriptions': 'My subscriptions',
  '/dashboard/customer/products': 'Available products',
  '/dashboard/customer/vendor': 'My delivery vendor',
  '/dashboard/customer/invoices': 'My invoices',
  '/dashboard/customer/profile': 'My profile',
  '/dashboard/vendor': 'Vendor workspace',
  '/dashboard/vendor/shipments': 'Assigned shipments',
  '/dashboard/vendor/delivered': 'Delivered',
  '/dashboard/vendor/customers': 'Assigned customers',
  '/dashboard/vendor/invoices': 'My invoices',
  '/dashboard/vendor/profile': 'My profile',
  '/dashboard/profile': 'Your profile'
}

export default function Header({ user }: { user: { contactNumber: string; role: string } | null }) {
  const pathname = usePathname()
  const router = useRouter()
  const title = titles[pathname] ?? 'Dairyland'
  const initials = user?.role === 'CUSTOMER' ? 'CU' : user?.role === 'VENDOR' ? 'VE' : 'AD'

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
    router.refresh()
  }

  return (
    <header className='sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-[#e7ece6] bg-[#fbfcfa]/95 px-5 backdrop-blur md:px-8'>
      <div className='flex min-w-0 items-center gap-3'>
        <SidebarTrigger className='md:hidden' />
        <div>
          <p className='text-xs font-medium tracking-[0.12em] text-[#839187] uppercase'>DAIRYLAND / OPERATIONS</p>
          <h1 className='mt-1 text-lg leading-none font-semibold text-[#20352a]'>{title}</h1>
        </div>
      </div>
      <div className='flex items-center gap-2 md:gap-3'>
        <div className='hidden h-9 w-56 items-center gap-2 rounded-lg border border-[#e4eae3] bg-white px-3 text-[#89958c] lg:flex'>
          <Search className='size-4' />
          <span className='text-xs'>Search anything</span>
          <kbd className='ms-auto rounded border border-[#e5eae5] px-1.5 py-0.5 text-[10px]'>Ctrl K</kbd>
        </div>
        <Button
          variant='ghost'
          size='icon'
          aria-label='Notifications'
          className='relative text-[#587060]'>
          <Bell className='size-[18px]' />
          <span className='absolute top-2 right-2 size-1.5 rounded-full bg-[#de765d]' />
        </Button>
        <span className='hidden h-8 w-px bg-[#e4eae3] sm:block' />
        <div className='flex items-center gap-2'>
          <span className='grid size-9 place-items-center rounded-full bg-[#e8f0e8] text-xs font-semibold text-[#28664b]'>
            {initials}
          </span>
          <div className='hidden leading-tight sm:block'>
            <p className='text-xs font-semibold text-[#263a2f]'>{user?.role ?? 'Administrator'}</p>
            <p className='mt-1 text-[11px] text-[#819087]'>{user?.contactNumber ?? 'Workspace preview'}</p>
          </div>
          <Button
            variant='ghost'
            size='icon-sm'
            aria-label='Sign out'
            title='Sign out'
            onClick={signOut}>
            <LogOut className='size-4' />
          </Button>
          <ChevronDown className='hidden size-3.5 text-[#829187] sm:block' />
        </div>
      </div>
    </header>
  )
}
