import { Opened, Opening } from '@/components/app/Opening'
import { Shell } from '@/components/app/Shell'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Opened />
      <Opening />
      <Shell>{children}</Shell>
    </>
  )
}
