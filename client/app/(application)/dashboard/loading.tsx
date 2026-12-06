export default function DashboardLoading() {
  return (
    <div className='mx-auto max-w-[1440px] animate-pulse px-5 py-8 md:px-8 md:py-10'>
      <div className='h-48 rounded-xl bg-[#e8f1e5]' />
      <div className='mt-7 grid gap-4 sm:grid-cols-3'>
        {[1, 2, 3].map(item => (
          <div
            key={item}
            className='h-32 rounded-xl border border-[#e7ece6] bg-white'
          />
        ))}
      </div>
      <div className='mt-10 h-6 w-64 rounded bg-[#e7ece6]' />
      <div className='mt-4 grid gap-3 sm:grid-cols-2'>
        {[1, 2, 3, 4].map(item => (
          <div
            key={item}
            className='h-24 rounded-xl border border-[#e7ece6] bg-white'
          />
        ))}
      </div>
    </div>
  )
}
