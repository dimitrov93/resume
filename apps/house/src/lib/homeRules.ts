import type { Member } from './types'

export type HomeKind = 'house' | 'block' | 'villa'
export type HomeHue = 'pine' | 'honey' | 'sky' | 'coral'
export type HomeLook = { name: string; kind: HomeKind; hue: HomeHue }
export type Person = Pick<Member, 'user_id' | 'name' | 'avatar_url'>
export type Home = HomeLook & { id: string; role: Member['role']; /** Only its owners still see it. */ deleted_at: string | null; people: Person[]; /** Tasks for today. */ today: number }
/** For me; `waiting` when I came with a link and an owner has to let me in. */
export type HomeInvite = HomeLook & { id: string; by: string | null; waiting: boolean }
export type Mine = { name: string; email: string; avatar_url: string; homes: Home[]; invites: HomeInvite[] }
/** What a link for an invitation led to. */
export type Opened = { is: 'mine' | 'waiting' | 'in' | 'wrong' | 'over'; home?: string; name?: string; kind?: HomeKind; hue?: HomeHue; by?: string | null; mail?: string }

export const KINDS: Record<HomeKind, string> = { house: 'Къща', block: 'Блок', villa: 'Вила' }
export const HUES: Record<HomeHue, { label: string; dot: string; soft: string }> = {
  pine: { label: 'Зелено', dot: '#1d9a70', soft: '#bfe3d3' },
  honey: { label: 'Жълто', dot: '#f5b82e', soft: '#ffd98a' },
  sky: { label: 'Синьо', dot: '#3f7fb8', soft: '#bcd8f1' },
  coral: { label: 'Червено', dot: '#e5533d', soft: '#ffc9bd' },
}
/** A deleted household can be brought back for so many days. */
export const KEPT_DAYS = 30

const DAY = 864e5
export const daysToRestore = (deletedAt: string, now = Date.now()) => Math.max(1, Math.ceil((Date.parse(deletedAt) + KEPT_DAYS * DAY - now) / DAY))
export const daysOfInvite = (expiresAt: string, now = Date.now()) => Math.max(1, Math.ceil((Date.parse(expiresAt) - now) / DAY))

/**
 * The household to open: the one from the link of a notification, else the last one on this phone.
 * Null shows the cards; `lost` is the last one when the person is not in it any more.
 */
export function pickHome(homes: Pick<Home, 'id' | 'deleted_at'>[], fromLink: string | null, last: { id: string; name: string } | null) {
  const live = (id: string) => homes.some((h) => h.id === id && !h.deleted_at)
  if (fromLink) return { id: live(fromLink) ? fromLink : null, lost: null }
  if (!last) return { id: null, lost: null }
  return live(last.id) ? { id: last.id, lost: null } : { id: null, lost: homes.some((h) => h.id === last.id) ? null : last.name }
}

/** What leaving asks for: another owner, deleting the household instead, or nothing. */
export function waysOut(members: Pick<Member, 'user_id' | 'role'>[], me: string): 'delete' | 'heir' | 'leave' {
  const others = members.filter((m) => m.user_id !== me)
  if (!others.length) return 'delete'
  return others.some((m) => m.role === 'owner') ? 'leave' : 'heir'
}

export const sameName = (typed: string, name: string) => typed.trim().toLowerCase() === name.trim().toLowerCase()
