'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, CircleCheck, LockKeyhole, Save, ShieldCheck, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { VendorProfile } from '../vendor-data'

type GraphqlResponse<T> = { data?: T; errors?: { message: string }[] }

async function mutate<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const response = await fetch('/api/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables })
  })
  const result = (await response.json()) as GraphqlResponse<T>
  if (!response.ok || result.errors?.length || !result.data) {
    throw new Error(result.errors?.[0]?.message ?? 'The request could not be completed.')
  }
  return result.data
}

export default function VendorProfileForm({ vendor: initialVendor }: { vendor: VendorProfile }) {
  const router = useRouter()
  const [vendor, setVendor] = useState(initialVendor)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const initials =
    vendor.username
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(name => name[0])
      .join('')
      .toUpperCase() || 'V'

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
      const data = await mutate<{ updateVendor: VendorProfile }>(
        `mutation UpdateMyVendorProfile($id: ID!, $vendor: VendorRequest!) {
          updateVendor(id: $id, vendor: $vendor) {
            id username contactNumber userRole commissionPercentage billingCycle
          }
        }`,
        {
          id: vendor.id,
          vendor: {
            username,
            contactNumber,
            password,
            commissionPercentage: Number(vendor.commissionPercentage),
            userRole: vendor.userRole,
            billingCycle: vendor.billingCycle
          }
        }
      )
      setVendor(data.updateVendor)

      const loginResponse = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactNumber, password, role: 'VENDOR' })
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
    <div className='mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-10'>
      <header className='mb-8 flex items-center gap-4'>
        <span className='grid size-12 shrink-0 place-items-center rounded-2xl bg-[#e8f1e5] text-[#34714d]'>
          <UserRound className='size-5' />
        </span>
        <div>
          <p className='text-xs font-semibold tracking-[0.14em] text-[#7d8b80] uppercase'>VENDOR WORKSPACE</p>
          <h1 className='font-heading mt-1 text-3xl font-semibold tracking-tight text-[#20352a]'>My profile</h1>
          <p className='mt-1 text-sm leading-6 text-[#7a887e]'>
            Manage your account details and keep your sign-in information up to date.
          </p>
        </div>
      </header>

      <div className='grid gap-6 lg:grid-cols-[minmax(260px,0.8fr)_minmax(0,1.6fr)]'>
        <aside className='overflow-hidden rounded-2xl border border-[#e1e9df] bg-gradient-to-br from-[#eef5eb] via-white to-[#f7faf6]'>
          <div className='p-6 sm:p-7'>
            <div className='flex size-16 items-center justify-center rounded-2xl bg-[#28664b] text-xl font-semibold text-white shadow-sm shadow-[#28664b]/15'>
              {initials}
            </div>
            <div className='mt-5 inline-flex items-center gap-1.5 rounded-full border border-[#dce9dc] bg-white/80 px-3 py-1 text-xs font-medium text-[#477252]'>
              <ShieldCheck className='size-3.5' />
              Vendor account
            </div>
            <h2 className='font-heading mt-4 text-2xl font-semibold tracking-tight break-words text-[#20352a]'>
              {vendor.username}
            </h2>
            <p className='mt-1 text-sm text-[#77867c]'>Your Dairyland delivery account</p>
          </div>

          <div className='border-t border-[#e5ece3] bg-white/70 px-6 py-5 sm:px-7'>
            <p className='text-xs font-semibold tracking-wide text-[#849188] uppercase'>Account details</p>
            <dl className='mt-3 space-y-3'>
              <div>
                <dt className='text-xs text-[#87938a]'>Name</dt>
                <dd className='mt-0.5 text-sm font-medium break-words text-[#34483a]'>{vendor.username}</dd>
              </div>
              <div>
                <dt className='text-xs text-[#87938a]'>Contact number</dt>
                <dd className='mt-0.5 text-sm font-medium text-[#34483a] tabular-nums'>{vendor.contactNumber}</dd>
              </div>
            </dl>
          </div>
        </aside>

        <section className='rounded-2xl border border-[#e7ece6] bg-white p-5 shadow-sm shadow-[#20352a]/[0.03] sm:p-7'>
          <div className='border-b border-[#edf0ec] pb-5'>
            <h2 className='font-heading text-xl font-semibold text-[#263b2f]'>Profile information</h2>
            <p className='mt-1 text-sm leading-6 text-[#7a887e]'>
              Update the name and contact details associated with your account.
            </p>
          </div>

          {(error || notice) && (
            <div
              role={error ? 'alert' : 'status'}
              className={`mt-5 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm leading-5 ${error ? 'border-[#f1d7cd] bg-[#fff6f2] text-[#a34f39]' : 'border-[#dce9dc] bg-[#f3f8f1] text-[#3d7550]'}`}>
              {error ? (
                <AlertCircle
                  aria-hidden='true'
                  className='mt-0.5 size-4 shrink-0'
                />
              ) : (
                <CircleCheck
                  aria-hidden='true'
                  className='mt-0.5 size-4 shrink-0'
                />
              )}
              <span>{error || notice}</span>
            </div>
          )}

          <form
            onSubmit={saveProfile}
            className='mt-6 space-y-6'>
            <div className='grid gap-5 sm:grid-cols-2'>
              <label className='block space-y-2 text-sm font-medium text-[#45594a]'>
                Name
                <Input
                  name='username'
                  defaultValue={vendor.username}
                  required
                  maxLength={50}
                  className='h-11 rounded-xl border-[#dce5da] px-3 text-sm focus-visible:border-[#75a184] focus-visible:ring-2 focus-visible:ring-[#75a184]/20'
                />
              </label>
              <label className='block space-y-2 text-sm font-medium text-[#45594a]'>
                Contact number
                <Input
                  name='contactNumber'
                  defaultValue={vendor.contactNumber}
                  required
                  maxLength={10}
                  className='h-11 rounded-xl border-[#dce5da] px-3 text-sm focus-visible:border-[#75a184] focus-visible:ring-2 focus-visible:ring-[#75a184]/20'
                />
              </label>
            </div>

            <div className='rounded-xl border border-[#edf0ec] bg-[#fafcf9] p-4 sm:p-5'>
              <div className='flex items-center gap-2 text-[#486a50]'>
                <LockKeyhole className='size-4' />
                <h3 className='text-sm font-semibold'>Sign-in security</h3>
              </div>
              <p className='mt-1.5 text-xs leading-5 text-[#7a887e]'>
                Choose a new password. It is required whenever you save profile changes.
              </p>
              <label className='mt-4 block space-y-2 text-sm font-medium text-[#45594a]'>
                New password
                <Input
                  name='password'
                  type='password'
                  required
                  minLength={6}
                  autoComplete='new-password'
                  placeholder='At least 6 characters'
                  className='h-11 rounded-xl border-[#dce5da] bg-white px-3 text-sm focus-visible:border-[#75a184] focus-visible:ring-2 focus-visible:ring-[#75a184]/20'
                />
              </label>
            </div>

            <div className='flex justify-end border-t border-[#edf0ec] pt-5'>
              <Button
                type='submit'
                disabled={pending}
                className='h-11 gap-2 rounded-xl bg-[#28664b] px-5 text-sm text-white shadow-sm hover:bg-[#1f553c]'>
                <Save className='size-4' />
                {pending ? 'Saving changes...' : 'Save changes'}
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  )
}
