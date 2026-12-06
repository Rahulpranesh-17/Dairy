'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { CustomerProfile } from './customer-types'

type GraphqlResponse<T> = { data?: T; errors?: { message: string }[] }

export default function CustomerProfileForm({ initialCustomer }: { initialCustomer: CustomerProfile }) {
  const router = useRouter()
  const [customer, setCustomer] = useState(initialCustomer)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    const formData = new FormData(formElement)
    const username = String(formData.get('username') ?? '').trim()
    const contactNumber = String(formData.get('contactNumber') ?? '').trim()
    const password = String(formData.get('password') ?? '')
    setPending(true)
    setError('')
    setNotice('')

    try {
      const response = await fetch('/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `mutation UpdateMyProfile($id: ID!, $customer: CustomerRequest!) {
            updateCustomer(id: $id, customer: $customer) {
              id username contactNumber userRole accountStatus billingCycle streetId
            }
          }`,
          variables: {
            id: customer.id,
            customer: {
              username,
              contactNumber,
              password,
              userRole: customer.userRole,
              accountStatus: customer.accountStatus,
              billingCycle: customer.billingCycle
            }
          }
        })
      })
      const result = (await response.json()) as GraphqlResponse<{ updateCustomer: CustomerProfile }>
      if (!response.ok || result.errors?.length || !result.data) {
        throw new Error(result.errors?.[0]?.message ?? 'Could not update your profile.')
      }

      setCustomer(result.data.updateCustomer)
      const loginResponse = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactNumber, password, role: 'CUSTOMER' })
      })
      if (!loginResponse.ok) {
        throw new Error(
          'Profile saved, but the session could not be refreshed. Sign in again with your updated credentials.'
        )
      }

      setNotice('Profile updated.')
      const passwordField = formElement.elements.namedItem('password')
      if (passwordField instanceof HTMLInputElement) passwordField.value = ''
      router.refresh()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not update your profile.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className='mx-auto max-w-4xl px-5 py-8 md:px-8 md:py-10'>
      <p className='text-xs font-semibold tracking-[0.14em] text-[#7d8b80] uppercase'>CUSTOMER WORKSPACE</p>
      <h1 className='font-heading mt-2 text-3xl font-semibold tracking-tight text-[#20352a]'>My profile</h1>
      <p className='mt-2 text-sm leading-6 text-[#7a887e]'>Update your account name, contact number and password.</p>
      <section className='mt-7 rounded-2xl border border-[#e7ece6] bg-white p-5 shadow-sm sm:p-7'>
        {(error || notice) && (
          <p
            role={error ? 'alert' : 'status'}
            className={`mb-5 rounded-xl border px-4 py-3 text-sm ${error ? 'border-[#f1d7cd] bg-[#fff6f2] text-[#a34f39]' : 'border-[#dce9dc] bg-[#f3f8f1] text-[#3d7550]'}`}>
            {error || notice}
          </p>
        )}
        <form
          onSubmit={saveProfile}
          className='grid gap-5 sm:grid-cols-2'>
          <label className='space-y-2 text-sm font-medium text-[#45594a]'>
            Name
            <Input
              name='username'
              defaultValue={customer.username}
              required
              maxLength={50}
              className='h-11 rounded-xl border-[#dce5da] px-3 text-sm'
            />
          </label>
          <label className='space-y-2 text-sm font-medium text-[#45594a]'>
            Contact number
            <Input
              name='contactNumber'
              defaultValue={customer.contactNumber}
              required
              maxLength={10}
              className='h-11 rounded-xl border-[#dce5da] px-3 text-sm'
            />
          </label>
          <label className='space-y-2 text-sm font-medium text-[#45594a] sm:col-span-2'>
            New password
            <Input
              name='password'
              type='password'
              required
              minLength={6}
              autoComplete='new-password'
              className='h-11 rounded-xl border-[#dce5da] px-3 text-sm'
            />
            <span className='block text-xs font-normal text-[#7a887e]'>
              A password is required whenever you save profile changes.
            </span>
          </label>
          <div className='sm:col-span-2'>
            <Button
              type='submit'
              disabled={pending}
              className='h-10 rounded-lg bg-[#28664b] px-4 text-sm text-white hover:bg-[#1f553c]'>
              {pending ? 'Saving...' : 'Save profile'}
            </Button>
          </div>
        </form>
      </section>
    </div>
  )
}
