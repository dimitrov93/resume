// Removes for good the households that were deleted more than 30 days ago: first their files, then everything else.
// pg_cron calls it at night, only when there are such.
import { serve } from '../_shared/job.ts'

const DAYS = 30

serve(async (db) => {
  const before = new Date(Date.now() - DAYS * 86_400_000).toISOString()
  const { data: homes, error } = await db.from('households').select('id').lt('deleted_at', before)
  if (error) throw error
  const files = db.storage.from('documents')
  for (const { id } of homes) {
    for (;;) {
      const { data: found, error: failed } = await files.list(id, { limit: 100 })
      if (failed) throw failed
      if (!found.length) break
      const { data: gone, error: kept } = await files.remove(found.map((f: { name: string }) => `${id}/${f.name}`))
      if (kept) throw kept
      // Nothing was removed: do not go round for ever.
      if (!gone.length) throw new Error('Files were not removed')
    }
    // It may have been brought back in the meantime.
    const { error: failed } = await db.from('households').delete().eq('id', id).lt('deleted_at', before)
    if (failed) throw failed
  }
  return Response.json({ dropped: homes.length })
})
