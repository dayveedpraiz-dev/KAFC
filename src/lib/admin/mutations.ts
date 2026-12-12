import 'server-only'
import { revalidatePath } from 'next/cache'

/**
 * After any admin change, drop cached RSC payloads everywhere so public
 * pages and the dashboard show fresh data on the next navigation.
 */
export function afterMutation() {
  revalidatePath('/', 'layout')
}

export const isUuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)

export function formString(formData: FormData, name: string): string | undefined {
  const v = formData.get(name)
  return typeof v === 'string' ? v : undefined
}

export function formBool(formData: FormData, name: string): boolean {
  const v = formData.get(name)
  return v === 'on' || v === 'true' || v === '1'
}
