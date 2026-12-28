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
    text: 'Профилът и всичко записано в приложението се пазят в Supabase, на сървъри в Европейския съюз. Виждат ги само членовете на домакинството. Сайтът работи на Vercel.',
  },
  {
    title: 'Касовите бележки',
    text: 'Когато снимаш касова бележка, снимката се изпраща на Google, за да я прочете техният AI Gemini. Google я пази ограничено време, за да следи за злоупотреби. Прочетеното и снимката остават при другите ти данни.',
  },
  {
    title: 'Списъкът с AI',
    text: 'Когато кажеш или напишеш на AI какво да купи, записът или текстът се изпраща на Google, за да го разбере Gemini, заедно с имената на списъците ти. Микрофонът работи само докато записваш. Ние не пазим записа, в приложението остават само продуктите, които добавиш. Google пази изпратеното ограничено време, за да следи за злоупотреби.',
  },
  {
    title: 'Какво не правим',
    text: 'Няма реклами и проследяване. Не продаваме данните. Освен за бележките и списъците с AI, не ги даваме на други и не ги ползваме за нищо извън приложението.',
  },
]

export default function PrivacyPage() {
  return (
    <main className="page">
      <h1>Поверителност</h1>
      <div className="card mt-4 grid gap-5 p-5">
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
        <p className="text-[15px] text-soft">Последна промяна: 28 декември 2026</p>
      </div>
      <Link href="/vlez" className="mt-4 flex h-11 items-center justify-center font-extrabold text-pine">Към входа</Link>
    </main>
  )
}
