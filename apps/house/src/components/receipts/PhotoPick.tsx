import { Icon } from '@/components/Icon'
import { MAX_PHOTOS } from '@/lib/receipt'

/** A button that opens the camera or the photos of the phone. */
export function PhotoPick({ label, className, onPick }: { label: string; className: string; onPick: (files: File[]) => void }) {
  return (
    <label className={`${className} flex cursor-pointer items-center justify-center gap-2.5 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-sun`}>
      <Icon name="camera" size={24} />
      {label}
      <input
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])].slice(0, MAX_PHOTOS)
          // The same photo can be picked again after a failure.
          e.target.value = ''
          if (files.length) onPick(files)
        }}
      />
    </label>
  )
}
