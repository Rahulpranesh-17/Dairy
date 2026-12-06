'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { CustomerOrder, CustomerProduct } from './customer-types'

type OrderItemInput = { milkType: string; deliverySession: string; quantity: string }
type GraphqlResponse<T> = { data?: T; errors?: { message: string }[] }

export default function CustomerOrderForm({
  customerId,
  streetId,
  products
}: {
  customerId: string
  streetId: string | null
  products: CustomerProduct[]
}) {
  const router = useRouter()
  const [items, setItems] = useState<OrderItemInput[]>([
    { milkType: products[0]?.milkType ?? '', deliverySession: 'MORNING', quantity: '1' }
  ])
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  function updateItem(index: number, field: keyof OrderItemInput, value: string) {
    setItems(current => current.map((item, itemIndex) => (itemIndex === index ? { ...item, [field]: value } : item)))
  }

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      !items.length ||
      items.some(item => !item.milkType || !Number.isFinite(Number(item.quantity)) || Number(item.quantity) <= 0)
    ) {
      setError('Choose a product and enter a quantity greater than zero for each item.')
      return
    }

    setPending(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `mutation PlaceMyOrder($order: OrderCreationRequest!) {
            createOrder(order: $order) { id }
          }`,
          variables: {
            order: {
              deliveredTo: customerId,
              street: streetId,
              orderStatus: 'PENDING',
              orderMilks: items.map(item => ({
                milkType: item.milkType,
                deliverySession: item.deliverySession,
                quantity: Number(item.quantity)
              }))
            }
          }
        })
      })
      const result = (await response.json()) as GraphqlResponse<{ createOrder: Pick<CustomerOrder, 'id'> }>
      if (!response.ok || result.errors?.length || !result.data) {
        throw new Error(result.errors?.[0]?.message ?? 'Could not place your order.')
      }

      setItems([{ milkType: products[0]?.milkType ?? '', deliverySession: 'MORNING', quantity: '1' }])
      setNotice('Order placed. Its delivery status will appear on the Deliveries page.')
      router.refresh()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not place your order.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className='mx-auto max-w-5xl space-y-6 px-5 py-8 md:px-8 md:py-10'>
      <header>
        <p className='text-xs font-semibold tracking-[0.14em] text-[#7d8b80] uppercase'>CUSTOMER WORKSPACE</p>
        <h1 className='font-heading mt-2 text-3xl font-semibold tracking-tight text-[#20352a]'>Place an order</h1>
        <p className='mt-2 text-sm leading-6 text-[#7a887e]'>Choose products, quantities and delivery times.</p>
      </header>

      {(error || notice) && (
        <p
          role={error ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-sm ${error ? 'border-[#f1d7cd] bg-[#fff6f2] text-[#a34f39]' : 'border-[#dce9dc] bg-[#f3f8f1] text-[#3d7550]'}`}>
          {error || notice}
        </p>
      )}

      <section className='rounded-2xl border border-[#e7ece6] bg-white p-5 shadow-sm sm:p-7'>
        {products.length ? (
          <form
            onSubmit={placeOrder}
            className='space-y-5'>
            {items.map((item, index) => (
              <div
                key={index}
                className='grid gap-4 rounded-xl border border-[#edf0ec] bg-[#fcfdfb] p-4 sm:grid-cols-[1.4fr_1fr_1fr_auto]'>
                <label className='space-y-2 text-sm font-medium text-[#45594a]'>
                  Product
                  <select
                    value={item.milkType}
                    onChange={event => updateItem(index, 'milkType', event.target.value)}
                    required
                    disabled={pending}
                    className='h-11 w-full rounded-xl border border-[#dce5da] bg-white px-3 text-sm'>
                    {products.map(product => (
                      <option
                        key={product.id}
                        value={product.milkType}>
                        {product.milkType.replaceAll('_', ' ').toLowerCase()} · ₹{product.pricePerQuantity}
                      </option>
                    ))}
                  </select>
                </label>
                <label className='space-y-2 text-sm font-medium text-[#45594a]'>
                  Delivery
                  <select
                    value={item.deliverySession}
                    onChange={event => updateItem(index, 'deliverySession', event.target.value)}
                    disabled={pending}
                    className='h-11 w-full rounded-xl border border-[#dce5da] bg-white px-3 text-sm'>
                    <option value='MORNING'>Morning</option>
                    <option value='EVENING'>Evening</option>
                    <option value='BOTH'>Morning and evening</option>
                  </select>
                </label>
                <label className='space-y-2 text-sm font-medium text-[#45594a]'>
                  Quantity
                  <Input
                    type='number'
                    min='0.01'
                    step='0.01'
                    value={item.quantity}
                    onChange={event => updateItem(index, 'quantity', event.target.value)}
                    required
                    disabled={pending}
                    className='h-11 rounded-xl border-[#dce5da] px-3 text-sm'
                  />
                </label>
                <Button
                  type='button'
                  variant='outline'
                  disabled={pending || items.length === 1}
                  onClick={() => setItems(current => current.filter((_, itemIndex) => itemIndex !== index))}
                  className='mt-6 h-11 rounded-xl border-[#dce5da]'>
                  Remove
                </Button>
              </div>
            ))}

            <div className='flex flex-wrap justify-between gap-3 border-t border-[#edf0ec] pt-5'>
              <Button
                type='button'
                variant='outline'
                disabled={pending}
                onClick={() =>
                  setItems(current => [
                    ...current,
                    { milkType: products[0].milkType, deliverySession: 'MORNING', quantity: '1' }
                  ])
                }
                className='h-10 rounded-lg border-[#dce5da]'>
                Add another product
              </Button>
              <Button
                type='submit'
                disabled={pending}
                className='h-10 rounded-lg bg-[#28664b] px-5 text-sm text-white hover:bg-[#1f553c]'>
                {pending ? 'Placing order...' : 'Place order'}
              </Button>
            </div>
          </form>
        ) : (
          <p className='rounded-xl bg-[#f7faf6] p-5 text-sm text-[#69776d]'>
            There are no products available to order right now.
          </p>
        )}
      </section>
    </div>
  )
}
