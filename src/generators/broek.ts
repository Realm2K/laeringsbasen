/**
 * Opgavegeneratorer: brøker og broen mellem brøk og decimaltal.
 * Understøtter Frederiks papirhæfte – varierer repræsentationer (pizza, chokoladebar, tallinje).
 */
import { formatFraction, formatMixed, formatQ } from '../core/format'
import type { MisconceptionId } from '../core/misconceptions'
import { type Q, add, cmp, dec, eq, gt, mul, q, sub, toPixelFloat } from '../core/q'
import { createRng, type Rng } from '../core/rng'
import { broekTilOrd } from '../core/talord'
import type { Generator, Task, Visual } from './types'
import { buildChoices, type ChoiceSpec, supportFor } from './util'

const SHAPES = ['pizza', 'bar', 'line'] as const
const fr = (n: number, d: number): string => `${n}/${d}`

function base(p: { seed: number; level: number; skill: string }, activity: string): Pick<Task, 'activity' | 'skill' | 'level' | 'seed'> {
  return { activity, skill: p.skill, level: p.level, seed: p.seed }
}

function shapeFor(rng: Rng, level: number): 'pizza' | 'bar' | 'line' {
  return level === 1 ? rng.pick(['pizza', 'bar'] as const) : rng.pick(SHAPES)
}

const wall = (rows: number[], highlight: { d: number; n: number; tone?: 'a' | 'b' | 'ok' }[] = []): Visual => ({ type: 'fractionwall', rows, highlight })

// ───────────────────────── Lige store dele ─────────────────────────

export const genFair: Generator = (p) => {
  const rng = createRng(p.seed)
  const d = rng.pick(p.level === 1 ? [2, 3, 4] : [3, 4, 5, 6, 8])
  const equal = rng.chance(0.5)
  const shape = rng.pick(['pizza', 'bar'] as const)
  const word = broekTilOrd(2, d).split(' ')[1] ?? ''
  const choices = buildChoices(
    rng,
    { label: equal ? 'Ja' : 'Nej' },
    [{ label: equal ? 'Nej' : 'Ja', misconception: 'ULIGE_DELE', feedback: equal ? 'Se, stykkerne er præcis lige store, når de lægges oven på hinanden.' : 'Stykkerne er ikke lige store. Så er det ikke ' + word + '.' }],
    2,
    true,
  )
  return {
    ...base(p, 'b-fair'),
    prompt: `Er figuren delt i ${word}?`,
    visual: { type: 'fraction', shape, n: 1, d, unequal: !equal },
    support: 'concrete',
    response: { kind: 'choice', choices, columns: 2 },
    proof: { type: 'row', items: [{ type: 'fraction', shape, n: 1, d, unequal: !equal }, { type: 'fraction', shape, n: 1, d }], captions: [equal ? 'Lige store dele' : 'Ulige dele', `Rigtige ${word}`] },
    explanation: `${word[0]?.toUpperCase()}${word.slice(1)} betyder ${d} lige store dele. ${equal ? 'Her er alle stykkerne lige store.' : 'Her er stykkerne ikke lige store.'}`,
    hints: {
      nudge: 'Er alle stykkerne præcis lige store?',
      visual: { text: `Sådan ser rigtige ${word} ud.`, visual: { type: 'fraction', shape, n: 0, d } },
      worked: { intro: 'Eksempel', steps: ['En pizza skåret i 4 stykker.', 'Hvis ét stykke er større end de andre, er det ikke fjerdedele.', 'Fjerdedele kræver 4 lige store stykker.'] },
    },
  }
}

export const genHvilkenFigur: Generator = (p) => {
  const rng = createRng(p.seed)
  const d = rng.pick(p.level === 1 ? [2, 3, 4] : [3, 4, 5, 6, 8])
  const shape = rng.pick(['pizza', 'bar'] as const)
  const other = shape === 'pizza' ? 'bar' : 'pizza'
  const choices = buildChoices(
    rng,
    { label: '', visual: { type: 'fraction', shape, n: 1, d } },
    [
      { label: '', visual: { type: 'fraction', shape: other, n: 1, d, unequal: true }, misconception: 'ULIGE_DELE', feedback: 'Stykkerne i den figur er ikke lige store.' },
      { label: '', visual: { type: 'fraction', shape, n: 1, d, unequal: true }, misconception: 'ULIGE_DELE', feedback: 'Det farvede stykke er større end de andre.' },
    ],
    3,
  )
  return {
    ...base(p, 'b-hvilken-figur'),
    prompt: `Hvilken figur viser ${fr(1, d)}?`,
    speak: `Hvilken figur viser ${broekTilOrd(1, d)}?`,
    support: 'concrete',
    response: { kind: 'choice', choices, columns: 3 },
    proof: { type: 'fraction', shape, n: 1, d },
    explanation: `${fr(1, d)} er ét af ${d} lige store stykker.`,
    hints: {
      nudge: 'Hvor mange stykker skal der være – og skal de være lige store?',
      visual: { text: 'Brøkvæggen', visual: wall([1, d], [{ d, n: 1, tone: 'ok' }]) },
      worked: { intro: 'Eksempel', steps: ['1/3: det hele deles i 3 lige store stykker.', 'Ét af stykkerne er farvet.'], visual: { type: 'fraction', shape: 'bar', n: 1, d: 3 } },
    },
  }
}

// ───────────────────────── Tæller og nævner ─────────────────────────

export const genHvorStorDel: Generator = (p) => {
  const rng = createRng(p.seed)
  const d = rng.pick(p.level === 1 ? [2, 3, 4, 5, 6] : [3, 4, 5, 6, 8, 10, 12])
  const n = rng.int(1, d - 1)
  const shape = shapeFor(rng, p.level)
  const ds: ChoiceSpec[] = ([
    { label: fr(d, n), misconception: 'TÆLLER_NÆVNER_BYTTET' },
    { label: fr(n, d - n), misconception: 'DEL_DEL', feedback: `Nævneren skal være alle ${d} stykker – også dem uden farve.` },
    { label: fr(d - n, d), misconception: 'DEL_DEL', feedback: 'Det er de stykker, der ikke er farvet.' },
  ] as ChoiceSpec[]).filter((c) => c.label !== fr(n, d))
  const choices = buildChoices(rng, { label: fr(n, d), speak: broekTilOrd(n, d) }, ds, 4)
  return {
    ...base(p, 'b-hvor-stor-del'),
    prompt: shape === 'line' ? 'Hvilken brøk viser pilen?' : 'Hvor stor en del er farvet?',
    visual: { type: 'fraction', shape, n, d },
    support: 'concrete',
    response: { kind: 'choice', choices, columns: 2 },
    proof: { type: 'fraction', shape, n, d },
    explanation: `Det hele er delt i ${d} lige store dele (nævneren). ${n} af dem er ${shape === 'line' ? 'talt med' : 'farvet'} (tælleren): ${fr(n, d)}.`,
    hints: {
      nudge: 'Hvor mange stykker er det hele delt i i alt?',
      visual: { text: 'Tæl alle stykkerne først.', visual: { type: 'fraction', shape, n: 0, d } },
      worked: { intro: 'Eksempel', steps: ['Det hele er delt i 5 stykker: nævneren er 5.', '2 er farvet: tælleren er 2.', 'Brøken er 2/5.'], visual: { type: 'fraction', shape: 'bar', n: 2, d: 5 } },
    },
    why: {
      question: 'Hvad fortæller nævneren?',
      choices: [
        { label: 'Hvor mange lige store dele det hele er delt i', correct: true },
        { label: 'Hvor mange dele der er farvet', correct: false },
        { label: 'Hvor mange dele der ikke er farvet', correct: false },
      ],
    },
  }
}

// ───────────────────────── Sammenlign ─────────────────────────

export const genSammenlignBroek: Generator = (p) => {
  const rng = createRng(p.seed)
  const kind = p.level === 1 ? rng.pick(['sameD', 'sameN'] as const) : p.level === 2 ? rng.pick(['sameD', 'sameN', 'sameN'] as const) : rng.pick(['sameN', 'half', 'half'] as const)
  let a: [number, number]
  let b: [number, number]
  let trap: MisconceptionId
  if (kind === 'sameD') {
    const d = rng.pick([5, 6, 8, 10, 12])
    const n1 = rng.int(1, d - 2)
    const n2 = rng.int(n1 + 1, d - 1)
    a = [n1, d]
    b = [n2, d]
    trap = 'TÆLLER_NÆVNER_BYTTET'
  } else if (kind === 'sameN') {
    const n = p.level === 1 ? 1 : rng.int(1, 3)
    const ds = rng.shuffle([2, 3, 4, 5, 6, 8, 10, 12].filter((x) => x > n)).slice(0, 2) as [number, number]
    a = [n, ds[0]]
    b = [n, ds[1]]
    trap = 'STOR_NÆVNER_STOR_BRØK'
  } else {
    // én under en halv, én over – med større tal i den mindste brøk (3/8 vs 4/7)
    const d1 = rng.pick([8, 10, 12])
    const d2 = rng.pick([5, 6, 7].filter((x) => x !== d1))
    const n1 = Math.floor(d1 / 2) - rng.int(1, 2)
    const n2 = Math.floor(d2 / 2) + 1
    a = [n1, d1]
    b = [n2, d2]
    trap = 'HALVDEL_REFERENCE'
  }
  if (rng.chance(0.5)) [a, b] = [b, a]
  const qa = q(a[0], a[1])
  const qb = q(b[0], b[1])
  const ask = p.level >= 2 && rng.chance(0.35) ? 'mindst' : 'stoerst'
  const aRight = ask === 'stoerst' ? gt(qa, qb) : gt(qb, qa)
  const right = aRight ? a : b
  const wrong = aRight ? b : a
  const choices = buildChoices(
    rng,
    { label: fr(right[0], right[1]), speak: broekTilOrd(right[0], right[1]) },
    [{ label: fr(wrong[0], wrong[1]), speak: broekTilOrd(wrong[0], wrong[1]), misconception: trap }],
    2,
  )
  const proof: Visual = wall([a[1], b[1]], [{ d: a[1], n: a[0], tone: 'a' }, { d: b[1], n: b[0], tone: 'b' }])
  const explanation =
    kind === 'sameD'
      ? `Stykkerne er lige store (samme nævner). ${Math.max(a[0], b[0])} stykker er mere end ${Math.min(a[0], b[0])}.`
      : kind === 'sameN'
        ? `Samme antal stykker, men jo flere stykker det hele deles i, jo mindre er hvert stykke. ${fr(1, Math.min(a[1], b[1]))} er større end ${fr(1, Math.max(a[1], b[1]))}.`
        : `Brug en halv som pejlemærke: ${fr(right[0] === a[0] && right[1] === a[1] ? a[0] : b[0], right[1])} er ${ask === 'stoerst' ? 'mere' : 'mindre'} end en halv – den anden er ${ask === 'stoerst' ? 'mindre' : 'mere'}.`
  return {
    ...base(p, 'b-sammenlign'),
    prompt: ask === 'stoerst' ? 'Hvilken brøk er størst?' : 'Hvilken brøk er mindst?',
    support: supportFor(p.level, 1, 2),
    visual: wall([a[1], b[1]]),
    response: { kind: 'choice', choices, columns: 2 },
    proof,
    explanation,
    hints: {
      nudge: kind === 'half' ? 'Er hver brøk mere eller mindre end en halv?' : kind === 'sameN' ? 'Hvilket stykke er størst: et stykke af ' + a[1] + ' eller af ' + b[1] + '?' : 'Stykkerne er lige store. Hvem har flest?',
      visual: { text: 'Brøkvæggen', visual: wall([2, a[1], b[1]], [{ d: a[1], n: a[0], tone: 'a' }, { d: b[1], n: b[0], tone: 'b' }]) },
      worked: { intro: 'Eksempel', steps: ['1/4 og 1/8', 'En kage i 4 stykker giver større stykker end i 8.', 'Så er 1/4 > 1/8 – selvom 8 > 4.'], visual: wall([4, 8], [{ d: 4, n: 1, tone: 'a' }, { d: 8, n: 1, tone: 'b' }]) },
    },
  }
}

// ───────────────────────── Lige store brøker ─────────────────────────

export const genLigeStore: Generator = (p) => {
  const rng = createRng(p.seed)
  const [n, d] = rng.pick(p.level === 1 ? ([[1, 2], [1, 3], [1, 4]] as const) : ([[1, 2], [2, 3], [3, 4], [1, 3], [2, 5], [3, 5], [1, 4]] as const))
  const k = rng.pick(p.level === 1 ? [2] : [2, 3, 4].filter((x) => d * x <= 12))
  const right = fr(n * k, d * k)
  const ds: ChoiceSpec[] = ([
    { label: fr(n + k, d + k), misconception: 'TÆLLER_NÆVNER_HVER_FOR_SIG', feedback: 'At lægge det samme til tæller og nævner giver ikke en lige så stor brøk.' },
    { label: fr(n, d * k), misconception: 'TÆLLER_NÆVNER_HVER_FOR_SIG', feedback: `Når stykkerne bliver ${k} gange mindre, skal du have ${k} gange så mange.` },
    { label: fr(n * k, d), misconception: 'TÆLLER_NÆVNER_HVER_FOR_SIG' },
    { label: fr(d * k, n * k), misconception: 'TÆLLER_NÆVNER_BYTTET' },
  ] as ChoiceSpec[]).filter((c) => !eq(parseFr(c.label), q(n, d)))
  const choices = buildChoices(rng, { label: right }, ds, 4)
  return {
    ...base(p, 'b-lige-store'),
    prompt: `Hvilken brøk er lige så stor som ${fr(n, d)}?`,
    support: supportFor(p.level, 1, 2),
    visual: { type: 'fraction', shape: 'bar', n, d },
    response: { kind: 'choice', choices, columns: 2 },
    proof: { type: 'row', items: [{ type: 'fraction', shape: 'bar', n, d }, { type: 'fraction', shape: 'bar', n: n * k, d: d * k }], captions: [fr(n, d), `Skær hvert stykke i ${k}: ${right}`] },
    explanation: `Skær hvert stykke i ${k} mindre stykker: Så er der ${d * k} stykker i alt, og ${n * k} af dem er farvet. ${fr(n, d)} = ${right}.`,
    hints: {
      nudge: 'Hvad sker der, hvis du skærer hvert stykke i flere lige store stykker?',
      visual: { text: 'Brøkvæggen', visual: wall([d, d * k], [{ d, n, tone: 'a' }, { d: d * k, n: n * k, tone: 'ok' }]) },
      worked: { intro: 'Eksempel', steps: ['1/2 af en kage.', 'Skær hvert stykke i 4: nu er der 8 stykker.', 'Den halve kage er 4 af dem: 1/2 = 4/8.'], visual: { type: 'row', items: [{ type: 'fraction', shape: 'bar', n: 1, d: 2 }, { type: 'fraction', shape: 'bar', n: 4, d: 8 }] } },
    },
  }
}

function parseFr(s: string): Q {
  const [a, b] = s.split('/').map(Number)
  return q(a ?? 0, b ?? 1)
}

// ───────────────────────── Tallinje og blandede tal ─────────────────────────

export const genBroekPlacer: Generator = (p) => {
  const rng = createRng(p.seed)
  const d = rng.pick(p.level === 1 ? [2, 3, 4] : [3, 4, 5, 6, 8])
  const maxW = p.level === 1 ? 1 : p.level === 2 ? 2 : 3
  let n = rng.int(1, d * maxW - 1)
  if (n % d === 0) n += 1
  const target = q(n, d)
  return {
    ...base(p, 'b-placer'),
    prompt: `Placér ${fr(n, d)} på tallinjen`,
    speak: `Placér ${broekTilOrd(n, d)} på tallinjen.`,
    support: 'picture',
    response: { kind: 'numberline', min: q(0), max: q(maxW), step: q(1, d), labelEvery: d, target, tolerance: q(0), closeTolerance: q(1, d), marker: 'pin', snap: true, fractionLabels: true },
    proof: { type: 'doubleline', max: maxW, denominator: d, marks: [{ value: target, tone: 'ok' }] },
    explanation: `Hver hel er delt i ${d} lige store dele. Tæl ${n} dele frem fra 0.`,
    hints: {
      nudge: 'Hvor mange dele er hver hel delt i?',
      visual: { text: 'Tallinjen med brøker', visual: { type: 'doubleline', max: maxW, denominator: d, marks: [] } },
      worked: { intro: 'Eksempel', steps: ['5/4: hver hel er delt i 4.', 'Tæl 5 fjerdedele frem fra 0.', '4/4 er 1, så 5/4 er én fjerdedel efter 1.'], visual: { type: 'doubleline', max: 2, denominator: 4, marks: [{ value: q(5, 4), tone: 'ok' }] } },
    },
  }
}

export const genBlandede: Generator = (p) => {
  const rng = createRng(p.seed)
  const d = rng.pick([2, 3, 4, 5, 6, 8])
  const w = rng.int(1, p.level >= 3 ? 3 : 2)
  const r = rng.int(1, d - 1)
  const improper = w * d + r
  const toMixed = rng.chance(0.5)
  const right = toMixed ? `${w} ${fr(r, d)}` : fr(improper, d)
  const ds: ChoiceSpec[] = toMixed
    ? [
        { label: `${w} ${fr(improper, d)}`, misconception: 'BLANDET_TAL' },
        { label: `${r} ${fr(w, d)}`, misconception: 'BLANDET_TAL' },
        { label: `${improper} ${fr(r, d)}`, misconception: 'BLANDET_TAL' },
        { label: `${w + 1} ${fr(r, d)}`, misconception: 'BLANDET_TAL' },
      ]
    : [
        { label: fr(w + r, d), misconception: 'BLANDET_TAL', feedback: `Hver hel er ${d}/${d}. ${w} hele er ${w * d}/${d}.` },
        { label: fr(w * r, d), misconception: 'BLANDET_TAL' },
        { label: fr(improper, d * w), misconception: 'TÆLLER_NÆVNER_HVER_FOR_SIG' },
      ]
  const choices = buildChoices(rng, { label: right }, ds, 4)
  return {
    ...base(p, 'b-blandede'),
    prompt: toMixed ? `Skriv ${fr(improper, d)} som blandet tal` : `Skriv ${w} ${fr(r, d)} som uægte brøk`,
    support: supportFor(p.level, 1, 2),
    visual: { type: 'doubleline', max: w + 1, denominator: d, marks: [{ value: q(improper, d), tone: 'a' }] },
    response: { kind: 'choice', choices, columns: 2 },
    proof: { type: 'doubleline', max: w + 1, denominator: d, marks: [{ value: q(improper, d), tone: 'ok' }] },
    explanation: `${fr(improper, d)} = ${w} hele (${w * d}/${d}) og ${fr(r, d)} = ${formatMixed(q(improper, d))}.`,
    hints: {
      nudge: `Hvor mange ${d}-dele er der i én hel?`,
      visual: { text: 'Tallinjen', visual: { type: 'doubleline', max: w + 1, denominator: d, marks: [] } },
      worked: { intro: 'Eksempel', steps: ['7/4', '4/4 = 1 hel.', '7/4 = 4/4 + 3/4 = 1 3/4.'], visual: { type: 'doubleline', max: 2, denominator: 4, marks: [{ value: q(7, 4), tone: 'ok' }] } },
    },
  }
}

// ───────────────────────── Brøk af et antal ─────────────────────────

export const genAfAntal: Generator = (p) => {
  const rng = createRng(p.seed)
  const d = rng.pick([2, 3, 4, 5, 6])
  const per = rng.int(2, p.level === 1 ? 4 : 6)
  const total = d * per
  const n = p.level === 1 ? 1 : rng.int(1, d - 1)
  const answer = n * per
  const mis: { value: Q; misconception: MisconceptionId; feedback?: string }[] = []
  if (n > 1) mis.push({ value: q(per), misconception: 'BRØK_AF_ANTAL_DIVISION', feedback: `${total} delt i ${d} grupper giver ${per} i hver. Men du skal have ${n} grupper.` })
  if (n > 1 && total % n === 0 && total / n !== answer) mis.push({ value: q(total / n), misconception: 'BRØK_AF_ANTAL_DIVISION', feedback: 'Del med nævneren – ikke tælleren.' })
  if (total - answer !== answer) mis.push({ value: q(total - answer), misconception: 'DEL_DEL' })
  return {
    ...base(p, 'b-af-antal'),
    prompt: `Hvad er ${fr(n, d)} af ${total}?`,
    speak: `Hvad er ${broekTilOrd(n, d)} af ${total}?`,
    visual: { type: 'groups', total, groups: d, highlight: 0 },
    support: supportFor(p.level, 1, 2),
    response: { kind: 'input', answer: q(answer), misconceptions: mis },
    proof: { type: 'groups', total, groups: d, highlight: n },
    explanation: `Del ${total} i ${d} lige store grupper: ${per} i hver. ${n} ${n === 1 ? 'gruppe' : 'grupper'} er ${answer}.`,
    hints: {
      nudge: `Hvor mange er der i hver gruppe, hvis ${total} deles i ${d}?`,
      visual: { text: 'Fordel tingene i grupper.', visual: { type: 'groups', total, groups: d, highlight: 0 } },
      worked: { intro: 'Eksempel', steps: ['2/3 af 12', '12 i 3 grupper: 4 i hver.', '2 grupper: 4 + 4 = 8.'], visual: { type: 'groups', total: 12, groups: 3, highlight: 2 } },
    },
  }
}

// ───────────────────────── Plus og minus ─────────────────────────

export const genBroekPlusMinus: Generator = (p) => {
  const rng = createRng(p.seed)
  const d = rng.pick([4, 5, 6, 8, 10, 12])
  const minus = p.level >= 2 && rng.chance(0.5)
  let a: number
  let b: number
  if (minus) {
    a = rng.int(3, d - 1)
    b = rng.int(1, a - 1)
  } else {
    const over = p.level >= 3 && rng.chance(0.5)
    a = over ? rng.int(2, d - 1) : rng.int(1, d - 2)
    b = over ? rng.int(Math.max(1, d - a + 1), d - 1) : rng.int(1, d - 1 - a)
    if (b < 1) b = 1
  }
  const res = minus ? a - b : a + b
  const resQ = q(res, d)
  const rightLabel = fr(res, d)
  const ds: ChoiceSpec[] = minus
    ? [
        { label: fr(a + b, d), misconception: 'TÆLLER_NÆVNER_HVER_FOR_SIG', feedback: 'Det er minus – stykker skal tages væk.' },
        { label: fr(res, 2 * d), misconception: 'TÆLLER_NÆVNER_HVER_FOR_SIG' },
      ]
    : [
        { label: fr(res, 2 * d), misconception: 'TÆLLER_NÆVNER_HVER_FOR_SIG', feedback: `Stykkerne er stadig ${broekTilOrd(2, d).split(' ')[1]}. Nævneren ændrer sig ikke.` },
        { label: fr(a * b, d), misconception: 'TÆLLER_NÆVNER_HVER_FOR_SIG' },
        { label: fr(res, d * d), misconception: 'TÆLLER_NÆVNER_HVER_FOR_SIG' },
      ]
  const valid = ds.filter((c) => !eq(parseFr(c.label), resQ))
  const choices = buildChoices(rng, { label: rightLabel }, valid, 4)
  return {
    ...base(p, 'b-plus-minus'),
    prompt: `${fr(a, d)} ${minus ? '−' : '+'} ${fr(b, d)} = ?`,
    support: supportFor(p.level, 1, 2),
    visual: { type: 'row', items: [{ type: 'fraction', shape: 'bar', n: a, d }, { type: 'fraction', shape: 'bar', n: b, d }] },
    response: { kind: 'choice', choices, columns: 2 },
    proof: { type: 'fraction', shape: 'bar', n: res, d, whole: Math.max(1, Math.ceil(res / d)) },
    explanation: `Nævneren fortæller stykkernes størrelse: ${broekTilOrd(2, d).split(' ')[1]}. ${a} ${minus ? '−' : '+'} ${b} = ${res} stykker. Svaret er ${fr(res, d)}${res > d ? ` = ${formatMixed(resQ)}` : ''}.`,
    hints: {
      nudge: 'Ændrer stykkernes størrelse sig, når du lægger dem sammen?',
      visual: { text: 'Chokoladebaren', visual: { type: 'fraction', shape: 'bar', n: a, d } },
      worked: { intro: 'Eksempel', steps: ['3/10 + 4/10', 'Tiendedele + tiendedele = tiendedele.', '3 + 4 = 7 tiendedele = 7/10 (ikke 7/20).'], visual: { type: 'fraction', shape: 'bar', n: 7, d: 10 } },
    },
  }
}

// ───────────────────────── Broen ─────────────────────────

const BRO: { n: number; d: number; dec: Q }[] = [
  { n: 1, d: 10, dec: dec(1, 1) },
  { n: 3, d: 10, dec: dec(3, 1) },
  { n: 7, d: 10, dec: dec(7, 1) },
  { n: 1, d: 100, dec: dec(1, 2) },
  { n: 9, d: 100, dec: dec(9, 2) },
  { n: 1, d: 2, dec: dec(5, 1) },
  { n: 1, d: 4, dec: dec(25, 2) },
  { n: 3, d: 4, dec: dec(75, 2) },
  { n: 1, d: 5, dec: dec(2, 1) },
  { n: 2, d: 5, dec: dec(4, 1) },
  { n: 3, d: 5, dec: dec(6, 1) },
  { n: 1, d: 20, dec: dec(5, 2) },
]

export const genBroekDecimal: Generator = (p) => {
  const rng = createRng(p.seed)
  const pool = p.level === 1 ? BRO.slice(0, 5) : BRO
  const item = rng.pick(pool)
  const toDec = rng.chance(0.5)
  const f = (x: Q): string => formatQ(x)
  let choices
  if (toDec) {
    const ds: ChoiceSpec[] = ([
      { label: `0,${item.n}${item.d}`.length < 8 ? `0,${item.n}${item.d}` : '', misconception: 'BRØK_KOMMA', feedback: 'Man kan ikke bare skrive tæller og nævner efter kommaet.' },
      { label: `0,${item.d}`, misconception: 'BRØK_KOMMA', feedback: `0,${item.d} er ${item.d}/${10 ** String(item.d).length}, ikke ${fr(item.n, item.d)}.` },
      { label: `${item.n},${item.d}`, misconception: 'BRØK_KOMMA' },
      { label: f(mul(item.dec, q(10))) === f(item.dec) ? '' : f(mul(item.dec, q(1, 10))), misconception: 'NUL_IGNORERES' },
    ] as ChoiceSpec[]).filter((c) => c.label !== '' && c.label !== f(item.dec))
    choices = buildChoices(rng, { label: f(item.dec) }, ds, 4)
  } else {
    const wrongFr: ChoiceSpec[] = []
    const decStr = f(item.dec)
    const digits = decStr.split(',')[1] ?? ''
    const naive = Number(digits.replace(/^0+/, ''))
    if (naive > 1 && !eq(q(1, naive), q(item.n, item.d))) wrongFr.push({ label: fr(1, naive), misconception: 'BRØK_KOMMA', feedback: `${decStr} betyder ${digits} ${digits.length === 1 ? 'tiendedele' : 'hundrededele'} – ikke 1/${naive}.` })
    const wrongPlace = digits.length === 1 ? fr(Number(digits), 100) : fr(Number(digits), 10)
    if (!eq(parseFr(wrongPlace), q(item.n, item.d))) wrongFr.push({ label: wrongPlace, misconception: digits.length === 1 ? 'PLADS_FORKERT' : 'NUL_IGNORERES' })
    wrongFr.push({ label: fr(item.d, item.n), misconception: 'TÆLLER_NÆVNER_BYTTET' })
    if (!eq(q(item.n + 1, item.d), q(item.n, item.d))) wrongFr.push({ label: fr(item.n + 1, item.d), misconception: 'BRØK_KOMMA' })
    choices = buildChoices(rng, { label: fr(item.n, item.d) }, wrongFr.filter((c) => !eq(parseFr(c.label), q(item.n, item.d))), 4)
  }
  const cells = Math.round(toPixelFloat(mul(item.dec, q(100))))
  const proof: Visual =
    item.d <= 10 || item.d === 20
      ? { type: 'doubleline', max: 1, denominator: item.d === 20 ? 20 : item.d, marks: [{ value: q(item.n, item.d), tone: 'ok' }] }
      : { type: 'grid100', filled: item.n * (100 / item.d) }
  return {
    ...base(p, 'br-broek-decimal'),
    prompt: toDec ? `Skriv ${fr(item.n, item.d)} som decimaltal` : `Skriv ${formatQ(item.dec)} som brøk`,
    support: supportFor(p.level, 1, 2),
    visual: { type: 'grid100', filled: cells },
    response: { kind: 'choice', choices, columns: 2 },
    proof: proof.type === 'grid100' ? proof : { type: 'row', items: [proof, { type: 'grid100', filled: cells }] },
    explanation: `${fr(item.n, item.d)} = ${formatQ(item.dec)}. Begge er ${formatQ(mul(item.dec, q(100)))} hundrededele af det hele.`,
    hints: {
      nudge: 'Kan du skrive brøken med nævneren 10 eller 100?',
      visual: { text: 'Hundredekvadratet', visual: { type: 'grid100', filled: cells } },
      worked: { intro: 'Eksempel', steps: ['1/4 = 25/100 (gang med 25).', '25 hundrededele = 0,25.'], visual: { type: 'grid100', filled: 25 } },
    },
  }
}

export const genFaelden: Generator = (p) => {
  const rng = createRng(p.seed)
  const dgt = rng.pick([2, 4, 5, 8])
  const decQ = dec(dgt, 1)
  const frQ = q(1, dgt)
  const c = cmp(decQ, frQ)
  const ds: ChoiceSpec[] = [
    { label: 'De er lige store', misconception: 'BRØK_KOMMA', feedback: `0,${dgt} er ${dgt} tiendedele = ${dgt}/10. Det er ikke det samme som 1/${dgt}.` },
    { label: c > 0 ? `1/${dgt}` : `0,${dgt}`, misconception: 'BRØK_KOMMA' },
  ]
  const choices = buildChoices(rng, { label: c > 0 ? `0,${dgt}` : `1/${dgt}` }, ds, 3)
  return {
    ...base(p, 'br-faelden'),
    prompt: `Hvad er størst: 0,${dgt} eller 1/${dgt}?`,
    speak: `Hvad er størst: nul komma ${dgt === 2 ? 'to' : dgt === 4 ? 'fire' : dgt === 5 ? 'fem' : 'otte'} eller ${broekTilOrd(1, dgt)}?`,
    support: 'abstract',
    response: { kind: 'choice', choices, columns: 3 },
    proof: { type: 'doubleline', max: 1, denominator: 10, marks: [{ value: decQ, tone: 'a' }, { value: frQ, tone: 'b' }] },
    explanation: `Faldgruben: 0,${dgt} er IKKE 1/${dgt}. 0,${dgt} = ${dgt}/10, og 1/${dgt} = ${formatQ(frQ)}.`,
    hints: {
      nudge: `Hvad betyder cifferet ${dgt} efter kommaet?`,
      visual: { text: 'Dobbelt-tallinjen', visual: { type: 'doubleline', max: 1, denominator: 10, marks: [] } },
      worked: { intro: 'Eksempel', steps: ['0,5 = 5/10 = 1/2.', '1/5 = 2/10 = 0,2.', 'Så er 0,5 > 1/5.'], visual: { type: 'doubleline', max: 1, denominator: 10, marks: [{ value: dec(5, 1), tone: 'a' }, { value: q(1, 5), tone: 'b' }] } },
    },
    why: {
      question: `Hvorfor er 0,${dgt} ikke det samme som 1/${dgt}?`,
      choices: [
        { label: `Fordi 0,${dgt} betyder ${dgt} tiendedele`, correct: true },
        { label: 'Fordi kommaet skal stå et andet sted', correct: false },
        { label: 'Fordi brøker altid er mindre end decimaltal', correct: false },
      ],
    },
  }
}

export { formatFraction, add, sub }

// ───────────────────────── Pejlemærket en halv ─────────────────────────

export const genBenchmark: Generator = (p) => {
  const rng = createRng(p.seed)
  const d = rng.pick(p.level === 1 ? [4, 5, 6, 8, 10] : [5, 6, 7, 8, 9, 10, 12])
  const allowHalf = p.level >= 2 && d % 2 === 0 && rng.chance(0.25)
  let n: number
  if (allowHalf) n = d / 2
  else {
    do n = rng.int(1, d - 1)
    while (2 * n === d || (p.level >= 3 && Math.abs(2 * n - d) > 2))
  }
  const rel = 2 * n < d ? 'mindre' : 2 * n > d ? 'mere' : 'lig'
  const LABEL = { mindre: 'Mindre end 1/2', lig: 'Lig med 1/2', mere: 'Mere end 1/2' } as const
  const half = d % 2 === 0 ? `${d / 2}` : `${(d - 1) / 2} og en halv`
  const why = `Halvdelen af ${d} stykker er ${half} stykker. ${n} er ${rel === 'mindre' ? 'mindre end' : rel === 'mere' ? 'mere end' : 'præcis'} ${half}.`
  const order: (keyof typeof LABEL)[] = p.level === 1 ? ['mindre', 'mere'] : ['mindre', 'lig', 'mere']
  const choices = order.map((k, i) => ({
    id: `c${i}`,
    label: LABEL[k],
    correct: k === rel,
    ...(k === rel ? {} : { misconception: 'HALVDEL_REFERENCE' as MisconceptionId, feedback: why }),
  }))
  const v = wall([2, d], [{ d: 2, n: 1, tone: 'b' }, { d, n, tone: 'a' }])
  return {
    ...base(p, 'b-benchmark'),
    prompt: p.level === 1 ? `Er ${fr(n, d)} mere eller mindre end 1/2?` : `Sammenlign ${fr(n, d)} med 1/2`,
    support: supportFor(p.level, 1, 2),
    visual: p.level === 1 ? wall([2, d], [{ d, n, tone: 'a' }]) : { type: 'fraction', shape: 'bar', n, d },
    response: { kind: 'choice', choices, columns: order.length },
    proof: v,
    explanation: `${why} Så er ${fr(n, d)} ${rel === 'lig' ? 'lig med' : rel === 'mindre' ? 'mindre end' : 'mere end'} en halv.`,
    hints: {
      nudge: `Hvad er halvdelen af ${d}?`,
      visual: { text: 'Læg brøken op ad en halv på brøkvæggen.', visual: wall([2, d]) },
      worked: {
        intro: 'Eksempel',
        steps: d === 10 ? ['3/8: halvdelen af 8 er 4.', '3 er mindre end 4.', 'Så er 3/8 mindre end en halv.'] : ['6/10: halvdelen af 10 er 5.', '6 er mere end 5.', 'Så er 6/10 mere end en halv.'],
        visual: d === 10 ? wall([2, 8], [{ d: 2, n: 1, tone: 'b' }, { d: 8, n: 3, tone: 'a' }]) : wall([2, 10], [{ d: 2, n: 1, tone: 'b' }, { d: 10, n: 6, tone: 'a' }]),
      },
    },
  }
}

// ───────────────────────── Op til en hel ─────────────────────────

export const genOpTilHel: Generator = (p) => {
  const rng = createRng(p.seed)
  const d = rng.pick(p.level === 1 ? [3, 4, 5, 6] : [4, 5, 6, 8, 10, 12])
  const n = rng.int(1, d - 1)
  const m = d - n
  const shape = p.level === 1 ? 'bar' : rng.pick(['bar', 'pizza'] as const)
  const ds: ChoiceSpec[] = [
    ...(n > 1 ? [{ label: fr(m, n), misconception: 'DEL_DEL' as MisconceptionId, feedback: `Den manglende del skal sammenlignes med det hele – ${d} stykker – ikke med den farvede del.` }] : []),
    { label: fr(n, d), misconception: 'DEL_DEL', feedback: `${fr(n, d)} er den del, der allerede er farvet. Hvor mange stykker mangler?` },
    { label: fr(m, 2 * d), misconception: 'TÆLLER_NÆVNER_HVER_FOR_SIG', feedback: `Stykkerne er stadig ${broekTilOrd(2, d).split(' ')[1]}. Nævneren skal ikke ændres.` },
  ]
  const choices = buildChoices(rng, { label: fr(m, d), speak: broekTilOrd(m, d) }, ds, p.level === 1 ? 3 : 4)
  return {
    ...base(p, 'b-op-til-hel'),
    prompt: `${fr(n, d)} + ? = 1`,
    speak: `Hvad mangler op til en hel? ${broekTilOrd(n, d)} plus hvad er en hel?`,
    support: supportFor(p.level, 1, 2),
    visual: { type: 'fraction', shape, n, d },
    response: { kind: 'choice', choices, columns: 2 },
    proof: { type: 'row', items: [{ type: 'fraction', shape: 'bar', n, d }, { type: 'fraction', shape: 'bar', n: m, d }], captions: [fr(n, d), `${fr(m, d)} mangler`] },
    explanation: `En hel er ${d}/${d}. Der er ${n} stykker, så der mangler ${d} − ${n} = ${m} stykker: ${fr(m, d)}.`,
    hints: {
      nudge: `Hvor mange stykker er en hel, når det er delt i ${d}?`,
      visual: { text: 'Tæl de hvide stykker.', visual: { type: 'fraction', shape: 'bar', n, d } },
      worked: {
        intro: 'Eksempel',
        steps: ['2/7 + ? = 1', 'En hel er 7/7.', '7 − 2 = 5, så der mangler 5/7.'],
        visual: { type: 'fraction', shape: 'bar', n: 2, d: 7 },
      },
    },
  }
}
