'use client'

import { Button } from '@/components/ui/button'

export default function DashboardError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className='mx-auto grid min-h-[55vh] max-w-xl place-content-center px-5 text-center'>
      <p className='text-xs font-semibold tracking-[0.14em] text-[#8c7b62] uppercase'>SOMETHING WENT AWRY</p>
      <h2 className='font-heading mt-3 text-2xl font-semibold text-[#263b2f]'>
        This part of the workspace did not load.
      </h2>
      <p className='mt-2 text-sm leading-6 text-[#7a887e]'>Your records are untouched. Try loading this view again.</p>
      <Button
        onClick={reset}
        className='mx-auto mt-5 rounded-lg bg-[#28664b] text-white hover:bg-[#1f553c]'>
        Try again
      </Button>
    </div>
  )
}
