import { HAIRS, SHIRTS, SKINS } from '@/lib/kids'
import type { Activity, Kid } from '@/lib/types'

export type KidLook = Pick<Kid, 'cut' | 'hair' | 'skin' | 'shirt'>
const ink = '#12302b'

/** The head alone, in the box "38 10 124 124". */
export function headDrawing(c: KidLook, p?: Activity) {
 const h=HAIRS[c.hair].hex,s=SKINS[c.skin].hex,sh=SHIRTS[c.shirt].hex,cap=p==='swim'
 const part=`<path d="M56 80C49 38 74 25 100 26c27-1 51 12 44 54-5-19-20-28-44-36-22 8-39 17-44 36z" fill="${h}"/>`
 const back={tails:`<ellipse cx="43" cy="88" rx="13" ry="24" fill="${h}" transform="rotate(14 43 88)"/><ellipse cx="157" cy="88" rx="13" ry="24" fill="${h}" transform="rotate(-14 157 88)"/><circle cx="52" cy="66" r="7" fill="${sh}"/><circle cx="148" cy="66" r="7" fill="${sh}"/>`,long:`<path d="M54 70c-5 34-6 56 4 66 24 8 60 8 84 0 10-10 9-32 4-66z" fill="${h}"/>`,curly:[[58,84],[52,64],[60,46],[76,33],[96,27],[116,29],[133,40],[145,56],[147,76],[141,90]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="15" fill="${h}"/>`).join(''),short:''}[c.cut]
 const front=cap?`<path d="M56 74C52 34 76 23 100 23s48 11 44 51c-24-15-64-15-88 0z" fill="${sh}"/><path d="M57 60c26-13 60-13 86 0" stroke="${ink}" stroke-width="4" fill="none"/><g fill="#9fd3ee" stroke="${ink}" stroke-width="4"><ellipse cx="83" cy="52" rx="13" ry="9"/><ellipse cx="117" cy="52" rx="13" ry="9"/></g>`
 :c.cut==='short'?`<path d="M56 78C48 38 74 23 102 25c30-3 50 16 42 53-3-11-8-18-15-22-8 5-18 4-24-3-7 8-22 11-32 4-8 5-14 11-17 21z" fill="${h}"/><path d="M92 29c0-11 9-17 20-15-6 4-6 9-3 14z" fill="${h}"/>`
 :c.cut==='curly'?[[70,50],[88,43],[107,43],[126,50]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="12" fill="${h}"/>`).join(''):part
 const hat=p==='art'?`<ellipse cx="96" cy="33" rx="43" ry="15" fill="#a93520" transform="rotate(-8 96 33)"/><path d="M94 20l3-9" stroke="#a93520" stroke-width="5" stroke-linecap="round"/>`:''
 return`<g class="kid-head">${cap?'':back}<circle cx="57" cy="84" r="8" fill="${s}"/><circle cx="143" cy="84" r="8" fill="${s}"/><ellipse cx="100" cy="78" rx="43" ry="41" fill="${s}"/>${front}${hat}
 <g fill="#ef8f73" opacity=".55"><circle cx="71" cy="96" r="7"/><circle cx="129" cy="96" r="7"/></g>
 <g class="kid-eyes" fill="${ink}"><ellipse cx="83" cy="82" rx="5.5" ry="6.8"/><ellipse cx="117" cy="82" rx="5.5" ry="6.8"/><circle cx="85" cy="79.5" r="2" fill="#fff"/><circle cx="119" cy="79.5" r="2" fill="#fff"/></g>
 <path d="M97 90q3 3 6 0" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".5"/><path d="M87 97h26c0 9-6 14-13 14s-13-5-13-14z" fill="#8a2a19"/><path d="M92 107c4-4 12-4 16 0-4 5-12 5-16 0z" fill="#f08a78"/></g>`}
/** The whole child, in the box "0 4 200 214", with what it holds for the activity. */
export function kidDrawing(c: KidLook, p?: Activity) {
 const s=SKINS[c.skin].hex,sh=SHIRTS[c.shirt].hex,skirt=c.cut==='tails'||c.cut==='long',book=p==='lang'||p==='lesson',gt=p==='music'
 const line=(d: string)=>`<path d="${d}" stroke="${s}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
 const sleeve=(d: string)=>`<path d="${d}" stroke="${sh}" stroke-width="18" stroke-linecap="round" fill="none"/>`
 const legs=line('M88 176v28')+line('M112 176v28')+`<g fill="${ink}"><path d="M94 212H74c-3-10 6-13 20-13zM106 212h20c3-10-6-13-20-13z"/></g>`
 const low=skirt?`<path d="M80 150h40l14 34c-20 8-48 8-68 0z" fill="${sh}"/><path d="M68 178c20 8 44 8 64 0l2 6c-20 8-48 8-68 0z" fill="#fff" opacity=".6"/>`:`<path d="M78 158h44l3 32h-20l-5-14-5 14H75z" fill="#274b63"/>`
 const wave=`<g class="kid-arm">${line('M125 130l24-22')}${sleeve('M122 132l8-7')}<circle cx="150" cy="106" r="8" fill="${s}"/>${p==='art'?`<path d="M148 114l14-34" stroke="#7a4700" stroke-width="5" stroke-linecap="round"/><path d="M158 82l5-18 6 21z" fill="#e5533d"/>`:''}</g>`
 const arms=book?sleeve('M80 131l-8 14')+sleeve('M120 131l8 14')+line('M70 146l16 14')+line('M130 146l-16 14')+`<path d="M100 144c-10-7-22-7-34-4v34c12-3 24-3 34 4 10-7 22-7 34-4v-34c-12-3-24-3-34 4z" fill="#f5b82e"/><path d="M100 144v34" stroke="#7a4700" stroke-width="3"/>`
 :gt?`<g transform="rotate(-24 100 160)"><rect x="112" y="152" width="70" height="9" rx="3" fill="#7a4700"/><rect x="178" y="148" width="17" height="17" rx="4" fill="#7a4700"/><circle cx="74" cy="157" r="25" fill="#c46f1a"/><circle cx="104" cy="157" r="19" fill="#c46f1a"/><circle cx="92" cy="157" r="9" fill="#5c3a05"/><path d="M66 157h114" stroke="#fff3dc" stroke-width="2"/></g>`+sleeve('M80 131l-9 13')+line('M69 146l12 18')+sleeve('M120 131l11 5')+line('M133 137l13 0')
 :sleeve('M79 131l-7 13')+line('M70 146l-9 19')+wave
 return`${p==='swim'?'':`<ellipse cx="100" cy="212" rx="54" ry="5" fill="${ink}" opacity=".18"/>`}<g class="kid-all">${legs}${low}<path d="M82 118c-7 2-9 8-8 16l3 30h46l3-30c1-8-1-14-8-16-10 6-26 6-36 0z" fill="${sh}"/><path d="M90 116h20v8c-6 5-14 5-20 0z" fill="${s}"/>${headDrawing(c,p)}${arms}</g>${p==='ball'?`<g class="kid-kicked"><circle cx="164" cy="197" r="16" fill="#fff" stroke="${ink}" stroke-width="3"/><path d="M164 189l8 6-3 9h-10l-3-9z" fill="${ink}"/></g>`:''}`}

/** A baby that sits, without anything in its hands. */
export function babyDrawing(c: KidLook) {
  const s = SKINS[c.skin].hex
  const sh = SHIRTS[c.shirt].hex
  const h = HAIRS[c.hair].hex
  return `<ellipse cx="100" cy="212" rx="66" ry="5" fill="${ink}" opacity=".18"/><g class="kid-all"><path d="M66 200c-8-44 8-74 34-74s42 30 34 74z" fill="${sh}"/><g stroke="${sh}" stroke-width="28" stroke-linecap="round" fill="none"><path d="M80 194l-26 4M120 194l26 4"/></g><ellipse cx="42" cy="196" rx="13" ry="15" fill="#fff"/><ellipse cx="158" cy="196" rx="13" ry="15" fill="#fff"/><path d="M74 146l-14 24" stroke="${sh}" stroke-width="18" stroke-linecap="round"/><circle cx="57" cy="175" r="9" fill="${s}"/><g class="kid-arm"><path d="M126 148l18-18" stroke="${sh}" stroke-width="18" stroke-linecap="round"/><circle cx="149" cy="125" r="9" fill="${s}"/></g><path d="M78 130c8 16 36 16 44 0 2 18-8 28-22 28s-24-10-22-28z" fill="#fff"/><g class="kid-head"><circle cx="50" cy="90" r="9" fill="${s}"/><circle cx="150" cy="90" r="9" fill="${s}"/><ellipse cx="100" cy="82" rx="51" ry="49" fill="${s}"/><path d="M100 36c-10-2-14-14-4-18 10-3 17 7 10 13-3 3-8 1-7-3" stroke="${h}" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M72 42c14-12 42-12 56 0-14-3-42-3-56 0z" fill="${h}"/><g fill="#ef8f73" opacity=".55"><circle cx="66" cy="104" r="9"/><circle cx="134" cy="104" r="9"/></g><g class="kid-eyes" fill="${ink}"><ellipse cx="80" cy="90" rx="6" ry="7.5"/><ellipse cx="120" cy="90" rx="6" ry="7.5"/><circle cx="82" cy="87" r="2.2" fill="#fff"/><circle cx="122" cy="87" r="2.2" fill="#fff"/></g><path d="M89 106q11 11 22 0" stroke="${ink}" stroke-width="3.2" stroke-linecap="round" fill="none"/></g></g>`
}
