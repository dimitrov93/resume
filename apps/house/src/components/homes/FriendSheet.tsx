'use client'

import { useHomes } from '@/lib/homes'
import { copyText, share } from '@/lib/share'
import { Icon } from '@/components/Icon'
import { Sheet } from '@/components/ui'
import { HouseBanner } from './House3D'

/** For friends: the app itself, with a household of their own. */
export function FriendSheet({ onClose }: { onClose: () => void }) {
  const { say } = useHomes()
  return (
    <Sheet title="Покани приятели" onClose={onClose}>
      <HouseBanner kind="block" hue="coral" height={160} className="rounded-[20px]" />
      <p className="my-4">Влизат със своя Gmail и си правят свое домакинство. Вие не виждате тяхното и те не виждат вашето.</p>
      <button className="main-btn" onClick={() => void share('„Вкъщи“: задачите, пазарът и всичко за дома на едно място.', window.location.origin, say)}>Прати линк към приложението</button>
    </Sheet>
  )
}

/** Something to copy with one tap. */
export function CopyRow({ text, label }: { text: string; label: string }) {
  const { say } = useHomes()
  return (
    <div className="flex items-center gap-3 rounded-[18px] bg-ground py-2 pr-2 pl-4">
      <span className="min-w-0 flex-1 font-extrabold break-all">{text}</span>
      <button aria-label={label} onClick={() => void copyText(text, say)} className="press grid size-11 shrink-0 place-items-center rounded-2xl bg-white"><Icon name="copy" size={22} /></button>
    </div>
  )
}

/** Without a household: what to tell the person who invites. */
export function WaitSheet({ onClose }: { onClose: () => void }) {
  const { mine } = useHomes()
  return (
    <Sheet title="Чакаш покана" onClose={onClose}>
      <div className="grid gap-4">
        <p>Кажи на човека, който те кани, точно този Gmail:</p>
        <CopyRow text={mine?.email ?? ''} label="Копирай имейла" />
        <p className="note">Щом те добави, домакинството се появява тук само. Можеш да си направиш и свое, едното не пречи на другото.</p>
        <form method="dialog"><button className="main-btn">Добре</button></form>
      </div>
    </Sheet>
  )
}
