// Turns a spoken or written wish ("два литра мляко от Lidl") into products with Gemini. The app finds them in the stores and saves them.
import { serveMembers } from '../_shared/gemini.ts'
import { names, replyToSaid } from '../_shared/said.ts'
import { SCHEMA, promptFor } from './prompt.ts'

serveMembers((key, form) => replyToSaid(key, form, promptFor(names(form, 'plain', 600), names(form, 'list', 50)), SCHEMA))
