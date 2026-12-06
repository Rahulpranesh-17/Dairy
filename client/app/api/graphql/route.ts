import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  const backendUrl = process.env.BACKEND_URL ?? 'http://localhost:8080'
  const cookieStore = await cookies()
  let accessToken = cookieStore.get('accessToken')?.value
  const refreshToken = cookieStore.get('refreshToken')?.value
  const headers = new Headers({ 'Content-Type': 'application/json' })
  const body = await request.text()

  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)

  try {
    let response = await fetch(`${backendUrl}/graphql`, {
      method: 'POST',
      headers,
      body,
      cache: 'no-store'
    })

    let refreshedCookies: string[] = []
    if (response.status === 401 && refreshToken) {
      const refresh = await fetch(`${backendUrl}/api/auth/refresh`, {
        method: 'POST',
        headers: { Cookie: `refreshToken=${refreshToken}` },
        cache: 'no-store'
      })
      refreshedCookies = refresh.headers.getSetCookie()
      const accessCookie = refreshedCookies.find(cookie => cookie.startsWith('accessToken='))
      accessToken = accessCookie?.split(';', 1)[0]?.slice('accessToken='.length)

      if (refresh.ok && accessToken) {
        headers.set('Authorization', `Bearer ${accessToken}`)
        response = await fetch(`${backendUrl}/graphql`, { method: 'POST', headers, body, cache: 'no-store' })
      }
    }

    const proxied = new NextResponse(response.body, {
      status: response.status,
      headers: { 'Content-Type': response.headers.get('Content-Type') ?? 'application/json' }
    })
    for (const cookie of refreshedCookies) proxied.headers.append('Set-Cookie', cookie)
    return proxied
  } catch {
    return NextResponse.json(
      { errors: [{ message: 'Dairyland service is unavailable. Check the backend connection.' }] },
      { status: 502 }
    )
  }
}
