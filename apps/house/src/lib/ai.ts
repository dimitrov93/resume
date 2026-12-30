import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from './supabase'

const PROBLEMS: Record<string, string> = {
  busy: 'В момента има много заявки. Опитай пак след минута.',
  used: 'Питанията на домакинството за днес свършиха. В „Профил“ пише кога има нови.',
  off: 'AI е спрян: липсва ключ за услугата.',
  forbidden: 'Нямаш достъп. Излез от профила и влез пак.',
}

/** The longest text that can be sent. */
export const MAX_TEXT = 2000
/** What was said (a recording) or written, ready to be sent. */
export function saidForm(said: File | string) {
  const body = new FormData()
  body.append(typeof said === 'string' ? 'text' : 'voice', said)
  return body
}

/** Calls a function that asks the AI. Gives its answer, or what to tell the person; `problems` are the ones only it has, `unread` is for all the rest. */
export async function askAi<T extends object>(name: string, body: FormData, unread: string, problems: Record<string, string> = {}): Promise<T | string> {
  const { data, error } = await supabase.functions.invoke<T>(name, { body })
  if (error instanceof FunctionsHttpError) {
    const { code } = await (error.context as Response).json().catch(() => ({ code: '' }))
    return problems[code] ?? PROBLEMS[code] ?? unread
  }
  return error || !data ? 'Няма връзка. Провери интернета и опитай пак.' : data
}
