// Turns what was said or written ("утре в 9 да се обадя на майстора") into tasks with Gemini. The app shows them and saves them.
import { serveMembers } from '../_shared/gemini.ts'
import { names, replyToSaid } from '../_shared/said.ts'
import { SCHEMA, promptFor } from './prompt.ts'

serveMembers((key, form) => replyToSaid(key, form, promptFor(names(form, 'me', 1)[0] ?? '', names(form, 'other', 10)), SCHEMA))
