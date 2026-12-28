/** Shown in place of the tasks when there are none: a cat asleep on the windowsill, with the sun or the moon outside. */
export function NoTasks() {
  const hour = new Date().getHours()
  const night = hour < 7 || hour >= 19
  return (
    <div className="mt-5 text-center">
      <svg aria-hidden viewBox="0 0 340 236" className="nap mx-auto w-full max-w-[380px]">
        <clipPath id="nap-window"><rect x="48" y="14" width="244" height="172" rx="22" /></clipPath>
        <g clipPath="url(#nap-window)">
          <rect x="48" y="14" width="244" height="172" fill={night ? '#1f4e79' : '#c3dcf0'} />
          {night ? (
            <>
              <path d="M112 40a24 24 0 1 0 22 34 20 20 0 0 1-22-34z" fill="#ffebc0" />
              {[[78, 96], [152, 34], [196, 62], [250, 38], [268, 88]].map(([x, y], i) => (
                <circle key={x} cx={x} cy={y} r={i % 2 ? 2 : 3} fill="#ffebc0" className="nap-star" style={{ animationDelay: `${i * -0.9}s` }} />
              ))}
            </>
          ) : (
            <>
              <circle cx="104" cy="62" r="22" fill="#f5b82e" />
              <path className="nap-cloud" d="M196 74a13 13 0 0 1 3-26 20 20 0 0 1 38-3 15 15 0 0 1 7 29z" fill="#fff" />
            </>
          )}
          <path d="M40 160c36-34 78-34 116-10 40-32 92-32 144 2v44H40z" fill={night ? '#0f5c4c' : '#1d9a70'} />
        </g>
        <path d="M170 14v172" stroke="#fff" strokeWidth="8" />
        <rect x="48" y="14" width="244" height="172" rx="22" fill="none" stroke="#fff" strokeWidth="12" />

        <g className="nap-plant">
          <path d="M276 158c-2-22-4-34-2-52M275 140c-16-2-22-12-22-24 14 0 22 10 22 24zM275 128c14-2 21-12 20-26-14 2-21 12-20 26z" fill="#116848" stroke="#116848" strokeWidth="3" strokeLinejoin="round" />
        </g>
        <path d="M256 154h40l-5 32h-30z" fill="#e5533d" />
        <path d="M253 150h46v10h-46z" fill="#a93520" />

        <rect x="22" y="184" width="296" height="16" rx="8" fill="#fff" />
        <path d="M44 200h252l-6 7H50z" fill="#d3e0dc" />

        <path className="nap-tail" d="M212 178c18 2 22 12 19 25-3 12 3 21 14 18" fill="none" stroke="#f0a03c" strokeWidth="13" strokeLinecap="round" />
        <g className="nap-body">
          <path d="M98 185c-4-38 22-64 62-64 42 0 66 28 63 64z" fill="#f0a03c" />
          <path d="M160 122l3 17M181 125l-1 17M200 135l-6 14" stroke="#c46f1a" strokeWidth="7" strokeLinecap="round" />
          <path d="M176 185c0-19 11-29 27-29" fill="none" stroke="#c46f1a" strokeWidth="4" strokeLinecap="round" />
        </g>
        <g className="nap-head">
          <path d="M82 146l1-25 20 13z" fill="#f0a03c" stroke="#f0a03c" strokeWidth="5" strokeLinejoin="round" />
          <path className="nap-ear" d="M120 133l19-13 2 25z" fill="#f0a03c" stroke="#f0a03c" strokeWidth="5" strokeLinejoin="round" />
          <ellipse cx="111" cy="158" rx="35" ry="27" fill="#f0a03c" />
          <path d="M140 143c8 10 8 21 0 30" fill="none" stroke="#c46f1a" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M111 133v9M101 135l1 6M121 135l-1 6" stroke="#c46f1a" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="111" cy="170" rx="16" ry="11" fill="#fff3dc" />
          <path d="M88 157c3 5 10 5 13 0M121 157c3 5 10 5 13 0M111 168v3c-1 4-6 4-7 1M111 171c1 4 6 4 7 1" fill="none" stroke="#12302b" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M107 164h8l-4 5z" fill="#a93520" stroke="#a93520" strokeWidth="2" strokeLinejoin="round" />
        </g>
        <path d="M118 185c0-8 6-11 14-11h14c8 0 12 5 12 11z" fill="#fff3dc" />

        {[0, 1, 2].map((i) => (
          <path key={i} className="nap-z" style={{ animationDelay: `${i * 1.4 - 4.2}s` }} d="M142 98h11l-11 13h11" fill="none" stroke={night ? '#fff' : '#12302b'} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </svg>
      <h2 className="mt-3">Няма нови задачи</h2>
    </div>
  )
}
