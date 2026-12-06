import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function POST() {
  const backendUrl = process.env.BACKEND_URL ?? 'http://localhost:8080'
  const refreshToken = (await cookies()).get('refreshToken')?.value

  if (!refreshToken)
    return NextResponse.json({ message: 'Your session has expired. Please sign in again.' }, { status: 401 })

  try {
    const response = await fetch(`${backendUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: { Cookie: `refreshToken=${refreshToken}` },
      cache: 'no-store'
    })
    const result = new NextResponse(response.body, { status: response.status })
    for (const cookie of response.headers.getSetCookie()) result.headers.append('Set-Cookie', cookie)
    return result
  } catch {
    return NextResponse.json(
      { message: 'Dairyland service is unavailable. Check the backend connection.' },
      { status: 502 }
    )
  }
}
