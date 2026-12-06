import 'server-only'
import { cookies } from 'next/headers'

type GraphqlResponse<T> = {
  data?: T
  errors?: { message: string }[]
}

export async function graphqlRequest<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const backendUrl = process.env.BACKEND_URL ?? 'http://localhost:8080'
  const accessToken = (await cookies()).get('accessToken')?.value
  const headers = new Headers({ 'Content-Type': 'application/json' })

  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)

  let response: Response
  try {
    response = await fetch(`${backendUrl}/graphql`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query, variables }),
      cache: 'no-store'
    })
  } catch {
    throw new Error('Dairyland service is unavailable. Check the backend connection.')
  }
  const result = (await response.json()) as GraphqlResponse<T>

  if (!response.ok || result.errors?.length || !result.data) {
    throw new Error(result.errors?.[0]?.message ?? `Request failed (${response.status})`)
  }

  return result.data
}

export async function getSession() {
  const token = (await cookies()).get('accessToken')?.value
  if (!token) return null

  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')) as {
      sub?: string
      role?: string
      exp?: number
    }
    if (payload.exp && payload.exp * 1000 <= Date.now()) return null
    if (!payload.sub || !payload.role) return null
    return { contactNumber: payload.sub, role: payload.role }
  } catch {
    return null
  }
}
