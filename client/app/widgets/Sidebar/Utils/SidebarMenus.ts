import type { IconName } from 'lucide-react/dynamic'

export interface sidebarMenus {
  label: string
  href: string
  icon?: IconName
}

export const contentMenus: sidebarMenus[] = [
  {
    label: 'Analytics',
    href: '/dashboard/admin/analytics',
    icon: 'chart-no-axes-combined'
  },
  {
    label: 'Admin',
    href: '/dashboard/admin',
    icon: 'shield'
  },
  {
    label: 'Customers',
    href: '/dashboard/admin/customers',
    icon: 'users'
  },
  {
    label: 'Milk',
    href: '/dashboard/admin/milk',
    icon: 'milk'
  },
  {
    label: 'Orders',
    href: '/dashboard/admin/orders',
    icon: 'clipboard-list'
  },
  {
    label: 'Shipments',
    href: '/dashboard/admin/shipments',
    icon: 'truck'
  },
  {
    label: 'Subscriptions',
    href: '/dashboard/admin/subscriptions',
    icon: 'repeat'
  },
  {
    label: 'Invoices',
    href: '/dashboard/admin/invoices',
    icon: 'receipt'
  },
  {
    label: 'Vendors',
    href: '/dashboard/admin/vendors',
    icon: 'map-pin'
  },
  {
    label: 'Streets',
    href: '/dashboard/admin/streets',
    icon: 'map'
  }
]

export const customerMenus: sidebarMenus[] = [
  { label: 'Orders', href: '/dashboard/customer/orders', icon: 'clipboard-list' },
  { label: 'Deliveries', href: '/dashboard/customer/deliveries', icon: 'truck' },
  { label: 'Subscriptions', href: '/dashboard/customer/subscriptions', icon: 'repeat' },
  { label: 'Products', href: '/dashboard/customer/products', icon: 'milk' },
  { label: 'Vendor', href: '/dashboard/customer/vendor', icon: 'map-pin' },
  { label: 'Invoices', href: '/dashboard/customer/invoices', icon: 'receipt' }
]

export const vendorMenus: sidebarMenus[] = [
  { label: 'Shipments', href: '/dashboard/vendor/shipments', icon: 'truck' },
  { label: 'Delivered', href: '/dashboard/vendor/delivered', icon: 'circle-check' },
  { label: 'Customers', href: '/dashboard/vendor/customers', icon: 'users' },
  { label: 'Invoices', href: '/dashboard/vendor/invoices', icon: 'receipt' }
]

export const footerMenus: sidebarMenus[] = [
  {
    label: 'Profile',
    href: '/dashboard/profile',
    icon: 'user-round'
  }
]
