import { NextResponse } from 'next/server'

export async function POST() {
  const response = NextResponse.json({ success: true })
  response.cookies.set('accessToken', '', { httpOnly: true, maxAge: 0, path: '/', sameSite: 'lax' })
  response.cookies.set('refreshToken', '', { httpOnly: true, maxAge: 0, path: '/', sameSite: 'lax' })
  return response
}
