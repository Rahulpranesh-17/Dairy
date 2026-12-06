'use client'

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem
} from '@/components/ui/sidebar'
import Link from 'next/link'
import React from 'react'
import { usePathname } from 'next/navigation'
import {
  Activity,
  CircleCheck,
  ClipboardList,
  Map,
  MapPin,
  Milk,
  Receipt,
  Repeat2,
  Shield,
  Truck,
  UserRound,
  Users
} from 'lucide-react'
import { contentMenus, customerMenus, footerMenus, sidebarMenus, vendorMenus } from './Utils/SidebarMenus'

const icons = {
  'chart-no-axes-combined': Activity,
  'circle-check': CircleCheck,
  shield: Shield,
  users: Users,
  milk: Milk,
  'clipboard-list': ClipboardList,
  truck: Truck,
  repeat: Repeat2,
  receipt: Receipt,
  'map-pin': MapPin,
  map: Map,
  'user-round': UserRound,
  'log-out': UserRound
}

function GroupSidebarMenuItem({ menu }: { menu: sidebarMenus }) {
  const pathname = usePathname()
  const Icon = menu.icon ? icons[menu.icon as keyof typeof icons] : null
  const isActive = menu.href === '/dashboard' ? pathname === menu.href : pathname.startsWith(menu.href)

  return (
    <SidebarMenuItem>
      <Link
        href={menu.href}
        className='block'>
        <SidebarMenuButton
          isActive={isActive}
          className='h-10 gap-3 rounded-md px-3 text-sm'>
          {Icon && <Icon className='size-4' />}
          <span>{menu.label}</span>
        </SidebarMenuButton>
      </Link>
    </SidebarMenuItem>
  )
}

function GroupSidebar({ groupHeader, groupMenus }: { groupHeader: string; groupMenus: sidebarMenus[] }) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{groupHeader}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {groupMenus.map(menu => (
            <GroupSidebarMenuItem
              key={menu.href}
              menu={menu}
            />
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

export default function SidebarWidget({ role = 'ADMIN' }: { role?: string }) {
  const visibleMenus = role === 'CUSTOMER' ? customerMenus : role === 'VENDOR' ? vendorMenus : contentMenus

  return (
    <Sidebar
      collapsible='icon'
      className='border-r border-[#dce7de] bg-[#f7faf6]'>
      <SidebarHeader className='px-5 pt-7 pb-6'>
        <Link
          href='/dashboard'
          className='flex items-center gap-3'>
          <span className='grid size-10 place-items-center rounded-xl bg-[#28664b] text-white'>
            <Milk className='size-5' />
          </span>
          <span className='min-w-0'>
            <span className='font-heading block text-base font-semibold tracking-tight text-[#173a2b]'>Dairyland</span>
            <span className='mt-0.5 block text-xs text-[#718477]'>Delivery operations</span>
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent className='px-3'>
        <GroupSidebar
          groupHeader={'WORKSPACE'}
          groupMenus={visibleMenus}
        />
      </SidebarContent>
      <SidebarFooter className='px-3 pb-4'>
        <GroupSidebar
          groupHeader={'ACCOUNT'}
          groupMenus={footerMenus}
        />
      </SidebarFooter>
    </Sidebar>
  )
}
