import { VERSION } from '@/lib/version'

/** Which version of the app is live; an open app compares it with its own (Fresh.tsx). */
export const dynamic = 'force-static'
export const GET = () => Response.json({ version: VERSION })
