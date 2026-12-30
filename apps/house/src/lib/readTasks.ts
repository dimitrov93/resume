import { askAi, saidForm } from './ai'
import { tasksFrom, type HeardTasks, type HeardTask } from './said'
import type { Member } from './types'

const UNREAD = 'Не успях да го разбера. Опитай пак с други думи.'

/** Sends what was said or written to be understood. Gives the tasks, or what to tell the person. */
export async function readTasks(said: File | string, me: string, members: Member[]): Promise<{ heard: string; tasks: HeardTask[] } | string> {
  const body = saidForm(said)
  members.forEach((m) => body.append(m.user_id === me ? 'me' : 'other', m.name))
  const heard = await askAi<HeardTasks>('read-tasks', body, UNREAD)
  if (typeof heard === 'string') return heard
  const words = heard.heard.trim()
  const tasks = tasksFrom(heard, me, members)
  if (tasks.length) return { heard: words, tasks }
  return words ? `Чух „${words.slice(0, 120)}“, но няма задача в това. Кажи какво има за правене.` : 'Не чух нищо. Опитай пак, по-близо до телефона.'
}
