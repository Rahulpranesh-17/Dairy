import React from 'react'
import { Footer, Header, SidebarWidget } from '@/app/widgets/'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { getSession } from '@/lib/server-data'
import { redirect } from 'next/navigation'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  if (!session) redirect('/login')

  return (
    <SidebarProvider defaultOpen>
      <SidebarWidget role={session.role} />
      <SidebarInset className='min-h-svh bg-[#fbfcfa]'>
        <Header user={session} />
        <main className='flex-1'>{children}</main>
        <Footer />
      </SidebarInset>
    </SidebarProvider>
  )
}
