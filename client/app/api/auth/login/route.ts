import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  const backendUrl = process.env.BACKEND_URL ?? 'http://localhost:8080'

  try {
    const response = await fetch(`${backendUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: await request.text(),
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
