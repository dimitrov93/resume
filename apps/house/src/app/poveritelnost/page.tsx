import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Поверителност, Вкъщи' }

const PARTS = [
  {
    title: 'Какво е това',
    text: '„Вкъщи“ е лично приложение за едно домакинство: задачи, пазар, коли и документи. Влизат само хора, които някой от домакинството е добавил.',
  },
  {
    title: 'Какво взимаме от Google',
    text: 'При вход с Google получаваме името, имейла и профилната снимка. Имейлът показва дали човекът има достъп, а името и снимката се виждат до неговите задачи. Нямаме достъп до поща, контакти, календар или файлове.',
  },
  {
    title: 'Къде стоят данните',
    text: 'Профилът и всичко записано в приложението се пазят в Supabase, на сървъри в Европейския съюз. Виждат ги само членовете на домакинството. Сайтът работи на Vercel. Без профил данните остават само в браузъра.',
  },
  {
    title: 'Какво не правим',
    text: 'Няма реклами и проследяване. Не продаваме и не даваме данните на други и не ги ползваме за нищо извън приложението.',
  },
]

export default function PrivacyPage() {
  return (
    <main className="page">
      <h1>Поверителност</h1>
      <div className="mt-4 grid gap-5 rounded-[24px] bg-white p-5">
        {PARTS.map((p) => (
          <section key={p.title}>
            <h2>{p.title}</h2>
            <p className="mt-1 leading-6 font-medium">{p.text}</p>
          </section>
        ))}
        <section>
          <h2>Изтриване</h2>
          <p className="mt-1 leading-6 font-medium">
            За да изтрием профила и данните ти, пиши на <a href="mailto:ts.dimitrov93@gmail.com" className="font-extrabold text-pine underline underline-offset-4">ts.dimitrov93@gmail.com</a>.
          </p>
        </section>
        <p className="text-[15px] text-soft">Последна промяна: 27 декември 2026</p>
      </div>
      <Link href="/vlez" className="mt-4 flex h-11 items-center justify-center font-extrabold text-pine">Към входа</Link>
    </main>
  )
}
