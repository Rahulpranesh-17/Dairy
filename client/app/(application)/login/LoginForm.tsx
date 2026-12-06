'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Milk } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type Role = 'ADMIN' | 'CUSTOMER' | 'VENDOR'

const roleNames: Record<Role, string> = {
  ADMIN: 'Administrator',
  CUSTOMER: 'Customer',
  VENDOR: 'Vendor'
}

export default function LoginForm({ role }: { role: Role }) {
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    const formData = new FormData(event.currentTarget)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactNumber: formData.get('contactNumber'), password: formData.get('password'), role })
      })
      if (!response.ok) {
        const result = await response.json().catch(() => null)
        if (response.status === 401 || response.status === 403) {
          throw new Error('Invalid contact number or password.')
        }
        const message = typeof result?.message === 'string' ? result.message : null
        throw new Error(message ?? 'We could not sign you in. Check your details and try again.')
      }
      router.push('/dashboard')
      router.refresh()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Sign in failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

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
            {roleNames[role].toUpperCase()} ACCESS
          </p>
          <h1 className='font-heading text-5xl leading-[1.08] font-medium tracking-tight xl:text-6xl'>
            Fresh mornings, thoughtfully delivered.
          </h1>
          <p className='mt-6 max-w-md text-base leading-7 text-white/70'>
            Sign in to your Dairyland {roleNames[role].toLowerCase()} workspace.
          </p>
        </div>
        <p className='relative text-xs text-white/45'>Dairyland delivery operations</p>
      </section>
      <section className='flex items-center justify-center px-5 py-12 sm:px-10'>
        <div className='w-full max-w-[400px]'>
          <div className='mb-10 flex items-center gap-3 lg:hidden'>
            <span className='grid size-10 place-items-center rounded-xl bg-[#28664b] text-white'>
              <Milk className='size-5' />
            </span>
            <span className='font-heading text-lg font-semibold text-[#173a2b]'>Dairyland</span>
          </div>
          <Link
            href='/login'
            className='mb-8 inline-flex items-center gap-2 text-xs font-medium text-[#718176] hover:text-[#28664b]'>
            <ArrowLeft className='size-3.5' /> Change workspace
          </Link>
          <p className='text-xs font-semibold tracking-[0.16em] text-[#728478] uppercase'>
            {roleNames[role].toUpperCase()} SIGN IN
          </p>
          <h2 className='font-heading mt-3 text-3xl font-semibold tracking-tight text-[#20352a]'>Welcome back</h2>
          <p className='mt-2 text-sm leading-6 text-[#79867d]'>
            Enter the contact number and password for your {roleNames[role].toLowerCase()} account.
          </p>
          <form
            onSubmit={signIn}
            className='mt-8 space-y-5'>
            <label className='block space-y-2 text-sm font-medium text-[#34473b]'>
              Contact number
              <Input
                name='contactNumber'
                type='tel'
                maxLength={10}
                required
                autoComplete='tel'
                placeholder='10-digit contact number'
                className='h-11 rounded-lg bg-white px-3 text-sm'
              />
            </label>
            <label className='block space-y-2 text-sm font-medium text-[#34473b]'>
              Password
              <Input
                name='password'
                type='password'
                required
                autoComplete='current-password'
                placeholder='Enter your password'
                className='h-11 rounded-lg bg-white px-3 text-sm'
              />
            </label>
            {error && (
              <p
                role='alert'
                className='rounded-lg border border-[#f1c9bd] bg-[#fff4f0] px-3 py-2.5 text-sm text-[#a34f39]'>
                {error}
              </p>
            )}
            <Button
              type='submit'
              disabled={loading}
              className='h-11 w-full rounded-lg bg-[#28664b] text-sm text-white hover:bg-[#1f553c]'>
              {loading ? 'Signing in...' : `Sign in as ${roleNames[role]}`}
              {!loading && <ArrowRight className='ms-auto size-4' />}
            </Button>
          </form>
        </div>
      </section>
    </main>
  )
}
