export default function CustomerPageError({ message }: { message: string }) {
  return (
    <div className='mx-auto max-w-3xl px-5 py-10'>
      <h1 className='font-heading text-2xl font-semibold text-[#20352a]'>Customer page unavailable</h1>
      <p
        role='alert'
        className='mt-4 rounded-lg border border-[#f1d7cd] bg-[#fff6f2] px-4 py-3 text-sm text-[#a34f39]'>
        {message}
      </p>
    </div>
  )
}
