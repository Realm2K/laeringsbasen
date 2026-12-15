/**
 * Opgavegeneratorer: Frederiks decimaltal-modul (hovedprioritet).
 * Alle tal er Q (rationale tal) – ingen floats.
 */
import { formatKr, formatQ } from '../core/format'
import type { MisconceptionId } from '../core/misconceptions'
import { type Q, add, cmp, dec, decimalPlaces, eq, gt, mid, q, roundTo, sub, toUnits, truncTo, lt } from '../core/q'
import { createRng, type Rng } from '../core/rng'
import { decimalTilOrd } from '../core/talord'
import type { Choice, Generator, Task, Visual } from './types'
import { buildChoices, type ChoiceSpec, supportFor } from './util'

const f = (x: Q, minDecimals = 0): string => formatQ(x, { minDecimals })
const places = (x: Q): number => decimalPlaces(x) ?? 0

/** Komma-opstilling som bevis */
const aligned = (rows: Q[], extra: Partial<Extract<Visual, { type: 'aligned' }>> = {}): Visual => ({
  type: 'aligned',
  rows,
  places: Math.max(...rows.map(places), extra.result ? places(extra.result) : 0),
  ...extra,
})

/** Zoom-tallinje fra et passende interval der indeholder alle tal */
function zoomFor(values: Q[], tones: ('a' | 'b' | 'c' | 'ok')[] = []): Visual {
  const lo = values.reduce((m, v) => (lt(v, m) ? v : m))
  const hi = values.reduce((m, v) => (gt(v, m) ? v : m))
  const min = q(Math.floor(lo.n / lo.d))
  let max = add(q(Math.floor(hi.n / hi.d)), q(1))
  if (cmp(max, min) <= 0) max = add(min, q(1))
  // zoom ind på tiendedel hvis alle tal ligger i samme tiendedel
  const t0 = truncTo(lo, 1)
  const zoomTo = eq(truncTo(hi, 1), t0) && !eq(lo, hi) ? { min: t0, max: add(t0, dec(1, 1)) } : undefined
  return {
    type: 'zoomline',
    min,
    max: eq(sub(max, min), q(1)) ? max : max,
    marks: values.map((v, i) => ({ value: v, tone: tones[i] ?? (i === 0 ? 'ok' : 'b'), label: f(v) })),
    zoomTo,
  }
}

const gridsFor = (values: Q[]): Visual => ({
  type: 'row',
  items: values.map((v) => ({ type: 'grid100', filled: toUnits(v, 2) }) as Visual),
  captions: values.map((v) => f(v)),
})

function base(p: { seed: number; level: number; skill: string }, activity: string): Pick<Task, 'activity' | 'skill' | 'level' | 'seed'> {
  return { activity, skill: p.skill, level: p.level, seed: p.seed }
}

/** Tilfældigt decimaltal: hele i [w0,w1], `pl` decimaler, sidste decimal ≠ 0 */
function randDec(rng: Rng, pl: number, w0 = 0, w1 = 0): Q {
  const whole = rng.int(w0, w1)
  if (pl === 0) return q(whole)
  const fr = rng.int(1, 10 ** pl - 1)
  const fixed = fr % 10 === 0 ? fr + rng.int(1, 9) : fr
  return dec(whole * 10 ** pl + Math.min(fixed, 10 ** pl - 1), pl)
}

// ───────────────────────── Tiendedele og hundrededele ─────────────────────────

export const genFarv: Generator = (p) => {
  const rng = createRng(p.seed)
  const hundred = p.skill !== 'd1-tiendedele' || p.level >= 3
  let target: Q
  if (!hundred) target = dec(rng.int(1, 9), 1)
  else if (p.skill === 'd1-tiendedele') target = dec(rng.int(1, 9), 1) // tiendedele i hundredekvadratet
  else {
    const kind = p.level === 1 ? 'mixed' : rng.pick(['mixed', 'zero', 'tenths'] as const)
    target = kind === 'zero' ? dec(rng.int(1, 9), 2) : kind === 'tenths' ? dec(rng.int(1, 9), 1) : dec(rng.int(11, 99), 2)
    if (kind === 'mixed' && toUnits(target, 2) % 10 === 0) target = add(target, dec(1, 2))
  }
  const units = hundred ? toUnits(target, 2) : toUnits(target, 1)
  const mis: { value: number; misconception: MisconceptionId; feedback?: string }[] = []
  if (hundred) {
    if (units < 10) mis.push({ value: units * 10, misconception: 'NUL_IGNORERES', feedback: `${f(target)} er ${units} hundrededele – ikke ${units} tiendedele. Nullet holder pladsen.` })
    if (units % 10 === 0) mis.push({ value: units / 10, misconception: 'PLADS_FORKERT', feedback: `${f(target)} er ${units / 10} tiendedele = ${units} hundrededele. Én række er en tiendedel.` })
  }
  const grid = hundred ? 'grid100' : 'bar10'
  const proof: Visual = hundred ? { type: 'grid100', filled: units } : { type: 'bar10', filled: units }
  return {
    ...base(p, 'd-farv'),
    prompt: `Farv ${f(target)} af ${hundred ? 'kvadratet' : 'stangen'}`,
    speak: `Farv ${decimalTilOrd(target)} af ${hundred ? 'kvadratet' : 'stangen'}.`,
    support: 'concrete',
    response: { kind: 'shade', grid, target: units, misconceptions: mis },
    proof,
    explanation: hundred
      ? `Kvadratet er 1 hel delt i 100. ${f(target)} = ${units} hundrededele = ${units}/100.`
      : `Stangen er 1 hel delt i 10. ${f(target)} = ${units} tiendedele = ${units}/10.`,
    hints: {
      nudge: hundred ? 'Hvor mange felter er hele kvadratet? Hvor mange er én række?' : 'Stangen er delt i 10. Hvor meget er hvert stykke værd?',
      visual: { text: hundred ? 'Én række = 0,1. Ét felt = 0,01.' : 'Hvert stykke er 0,1.', visual: hundred ? { type: 'grid100', filled: 10 } : { type: 'bar10', filled: 1 } },
      worked: {
        intro: 'Eksempel',
        steps: hundred ? ['0,23 = 2 tiendedele og 3 hundrededele.', '2 hele rækker (20 felter) + 3 felter.', 'I alt 23 felter af 100.'] : ['0,4 = 4 tiendedele.', 'Farv 4 af de 10 stykker.'],
        visual: hundred ? { type: 'grid100', filled: 23 } : { type: 'bar10', filled: 4 },
      },
    },
  }
}

export const genAflaes: Generator = (p) => {
  const rng = createRng(p.seed)
  const tenths = p.skill === 'd1-tiendedele'
  let value: Q
  if (tenths) value = dec(rng.int(1, 9), 1)
  else value = rng.chance(0.3) ? dec(rng.int(1, 9), 2) : dec(rng.int(11, 99), 2)
  const pl = tenths ? 1 : 2
  const u = toUnits(value, pl)
  const visual: Visual = tenths ? { type: 'bar10', filled: u } : { type: 'grid100', filled: u }
  const ds: ChoiceSpec[] = []
  if (tenths) {
    ds.push({ label: f(dec(u, 2)), misconception: 'PLADS_FORKERT', feedback: `${f(dec(u, 2))} er ${u} hundrededele. Hvert stykke i stangen er en tiendedel.` })
    ds.push({ label: String(u), misconception: 'TO_HELE_TAL', feedback: `${u} ville være ${u} hele stænger. Her er det ${u} stykker af én stang.` })
    if (u !== 1) ds.push({ label: `1/${u}`, misconception: 'BRØK_KOMMA', feedback: `1/${u} er ét stykke af ${u}. Her er det ${u} stykker af 10: ${u}/10.` })
    ds.push({ label: f(dec(10 - u, 1)), misconception: 'DEL_DEL', feedback: 'Det er de stykker, der ikke er farvet.' })
  } else {
    if (u < 10) ds.push({ label: f(dec(u, 1)), misconception: 'NUL_IGNORERES', feedback: `${f(dec(u, 1))} ville være ${u} hele rækker. Her er der kun ${u} felter.` })
    ds.push({ label: u >= 10 ? f(dec(u, 1)) : f(dec(u, 3)), misconception: 'PLADS_FORKERT', feedback: 'Én hel række er en tiendedel, ét felt er en hundrededel.' })
    ds.push({ label: String(u), misconception: 'TO_HELE_TAL', feedback: `${u} ville være ${u} hele kvadrater. Her er det ${u} felter af 100.` })
    const rev = (u % 10) * 10 + Math.floor(u / 10)
    if (rev !== u && rev > 0) ds.push({ label: f(dec(rev, 2)), misconception: 'PLADS_FORKERT', feedback: 'Hele rækker er tiendedele, enkelte felter er hundrededele.' })
  }
  const choices = buildChoices(rng, { label: f(value) }, ds, 4)
  return {
    ...base(p, 'd-aflaes'),
    prompt: `Hvilket decimaltal viser ${tenths ? 'stangen' : 'kvadratet'}?`,
    visual,
    support: 'concrete',
    response: { kind: 'choice', choices, columns: 2 },
    proof: { type: 'row', items: [visual, { type: 'placevalue', value, wholeDigits: 1, places: pl }] },
    explanation: tenths ? `${u} af 10 stykker er farvet: ${u}/10 = ${f(value)}.` : `${u} af 100 felter er farvet: ${u}/100 = ${f(value)}.`,
    hints: {
      nudge: tenths ? 'Hvor mange stykker er hele stangen delt i?' : 'Hvor mange hele rækker? Hvor mange enkelte felter?',
      visual: { text: 'Her er pladserne i positionstavlen.', visual: { type: 'placevalue', value: q(0), wholeDigits: 1, places: pl } },
      worked: {
        intro: 'Eksempel',
        steps: tenths ? ['3 af 10 stykker er farvet.', '3/10 = 0,3.'] : ['4 hele rækker = 4 tiendedele.', '7 enkelte felter = 7 hundrededele.', 'I alt 0,47.'],
        visual: tenths ? { type: 'bar10', filled: 3 } : { type: 'grid100', filled: 47 },
      },
    },
    why: {
      question: tenths ? `Hvorfor er det ${f(value)} og ikke ${u}?` : `Hvorfor skriver vi ${f(value)}?`,
      choices: tenths
        ? [{ label: `Fordi det er ${u} tiendedele af én hel`, correct: true }, { label: 'Fordi der er et komma', correct: false }, { label: `Fordi ${u} er mindre end 10`, correct: false }]
        : [{ label: `Fordi det er ${u} hundrededele af én hel`, correct: true }, { label: 'Fordi der er 100 felter', correct: false }, { label: `Fordi ${u} er et lille tal`, correct: false }],
    },
  }
}

export const genMaal: Generator = (p) => {
  const rng = createRng(p.seed)
  const tenths = p.skill === 'd1-tiendedele'
  if (tenths) {
    const dm = rng.int(1, 9)
    const toDm = rng.chance(0.6)
    const m = dec(dm, 1)
    return {
      ...base(p, 'd-maal'),
      prompt: toDm ? `${f(m)} m = ? dm` : `${dm} dm = ? m`,
      speak: toDm ? `Hvor mange decimeter er ${decimalTilOrd(m)} meter?` : `Hvor mange meter er ${dm} decimeter?`,
      visual: { type: 'tape', cm: dm * 10, maxCm: 100 },
      support: 'concrete',
      response: toDm
        ? { kind: 'input', answer: q(dm), unit: 'dm', misconceptions: [{ value: q(dm * 10), misconception: 'ENHED_FORKERT', feedback: `${dm * 10} er centimeter. 1 m = 10 dm.` }, { value: dec(dm, 2), misconception: 'PLADS_FORKERT' }] }
        : { kind: 'input', answer: m, unit: 'm', misconceptions: [{ value: q(dm), misconception: 'ENHED_FORKERT', feedback: `${dm} m ville være ${dm * 10} dm. 1 dm er kun 0,1 m.` }, { value: dec(dm, 2), misconception: 'PLADS_FORKERT', feedback: `1 dm er en tiendedel meter, så ${dm} dm = ${f(m)} m.` }] },
      proof: { type: 'tape', cm: dm * 10, maxCm: 100 },
      explanation: `1 meter = 10 decimeter. Så 1 dm = 0,1 m, og ${dm} dm = ${f(m)} m.`,
      hints: {
        nudge: 'Hvor mange decimeter er der i 1 meter?',
        visual: { text: 'Målebåndet viser 1 m delt i 10 dm.', visual: { type: 'tape', cm: 100, maxCm: 100 } },
        worked: { intro: 'Eksempel', steps: ['1 m = 10 dm.', '0,3 m = 3 tiendedele meter = 3 dm.'], visual: { type: 'tape', cm: 30, maxCm: 100 } },
      },
    }
  }
  const cm = p.level === 1 ? rng.int(101, 199) : rng.int(101, 299)
  const fixedCm = cm % 10 === 0 ? cm + 3 : cm
  const m = dec(fixedCm, 2)
  const toCm = rng.chance(0.5)
  return {
    ...base(p, 'd-maal'),
    prompt: toCm ? `${f(m)} m = ? cm` : `${fixedCm} cm = ? m`,
    speak: toCm ? `Hvor mange centimeter er ${decimalTilOrd(m)} meter?` : `Hvor mange meter er ${fixedCm} centimeter?`,
    visual: { type: 'tape', cm: fixedCm, maxCm: 300 },
    support: p.level >= 3 ? 'abstract' : 'concrete',
    response: toCm
      ? { kind: 'input', answer: q(fixedCm), unit: 'cm', misconceptions: [{ value: dec(fixedCm, 1), misconception: 'ENHED_FORKERT', feedback: '1 m = 100 cm – ikke 10 cm.' }, { value: q(Math.floor(fixedCm / 100) * 100 + (fixedCm % 100) * 10), misconception: 'TO_HELE_TAL' }] }
      : { kind: 'input', answer: m, unit: 'm', misconceptions: [{ value: dec(fixedCm, 1), misconception: 'ENHED_FORKERT', feedback: '100 cm = 1 m, så vi dividerer med 100 – ikke 10.' }, { value: dec(fixedCm, 3), misconception: 'ENHED_FORKERT' }] },
    proof: { type: 'tape', cm: fixedCm, maxCm: 300 },
    explanation: `1 m = 100 cm. ${f(m)} m = ${Math.floor(fixedCm / 100)} m og ${fixedCm % 100} cm = ${fixedCm} cm.`,
    hints: {
      nudge: 'Hvor mange centimeter er der i 1 meter?',
      visual: { text: 'Målebåndet.', visual: { type: 'tape', cm: fixedCm, maxCm: 300 } },
      worked: { intro: 'Eksempel', steps: ['1,25 m = 1 m og 25 cm.', '1 m = 100 cm.', '100 cm + 25 cm = 125 cm.'], visual: { type: 'tape', cm: 125, maxCm: 300 } },
    },
  }
}

export const genPenge: Generator = (p) => {
  const rng = createRng(p.seed)
  const kind = rng.pick(p.level === 1 ? (['kr2ore'] as const) : (['kr2ore', 'ore2kr', 'zero'] as const))
  let ore: number
  if (kind === 'zero') ore = rng.int(1, 9) * 100 + rng.int(1, 9) // fx 4,05 kr.
  else ore = rng.int(1, 9) * 100 + rng.int(11, 99)
  if (kind !== 'zero' && ore % 10 === 0) ore += 5
  const kr = dec(ore, 2)
  const toOre = kind !== 'ore2kr'
  const wholeKr = Math.floor(ore / 100)
  const rest = ore % 100
  const mis: { value: Q; misconception: MisconceptionId; feedback?: string }[] = toOre
    ? [
        { value: q(wholeKr * 10 + rest), misconception: rest < 10 ? 'NUL_IGNORERES' : 'ENHED_FORKERT', feedback: '1 krone = 100 øre.' },
        { value: q(wholeKr * 100 + rest * 10), misconception: 'NUL_IGNORERES' },
      ]
    : [
        { value: dec(ore, 1), misconception: 'ENHED_FORKERT', feedback: '100 øre = 1 krone, så vi dividerer med 100.' },
        { value: dec(ore, 3), misconception: 'ENHED_FORKERT' },
      ]
  return {
    ...base(p, 'd-penge'),
    prompt: toOre ? `${f(kr, 2)} kr. = ? øre` : `${ore} øre = ? kr.`,
    speak: toOre ? `Hvor mange øre er ${f(kr, 2)} kroner?` : `Hvor mange kroner er ${ore} øre?`,
    visual: { type: 'money', ore },
    support: p.level >= 3 ? 'abstract' : 'concrete',
    response: { kind: 'input', answer: toOre ? q(ore) : kr, unit: toOre ? 'øre' : 'kr.', misconceptions: mis },
    proof: { type: 'row', items: [{ type: 'money', ore }, { type: 'placevalue', value: kr, wholeDigits: 1, places: 2 }] },
    explanation: `1 kr. = 100 øre, så 0,01 kr. = 1 øre. ${f(kr, 2)} kr. = ${wholeKr} kr. og ${rest} øre = ${ore} øre.`,
    hints: {
      nudge: 'Hvor mange øre er 1 krone?',
      visual: { text: 'Her er pengene.', visual: { type: 'money', ore } },
      worked: { intro: 'Eksempel', steps: ['3,05 kr. = 3 kr. og 5 øre.', '3 kr. = 300 øre.', '300 + 5 = 305 øre.'], visual: { type: 'money', ore: 305 } },
    },
  }
}

// ───────────────────────── Pladsværdi ─────────────────────────

export const genByg: Generator = (p) => {
  const rng = createRng(p.seed)
  const pl = p.level >= 3 ? 3 : 2
  const wholeDigits = p.level >= 4 ? 2 : 1
  // tal med et nul som pladsholder er pædagogisk vigtigst (2,07)
  const w = wholeDigits === 2 ? rng.int(10, 99) : rng.int(1, 9)
  let frac: number
  if (rng.chance(0.6)) frac = pl === 2 ? rng.int(1, 9) : rng.pick([rng.int(1, 9), rng.int(1, 9) * 10 + 0 * 1, rng.int(1, 9) * 100 + rng.int(1, 9)])
  else frac = rng.int(1, 10 ** pl - 1)
  if (frac % 10 === 0) frac += 1
  const target = dec(w * 10 ** pl + frac, pl)
  const digits = String(frac).padStart(pl, '0')
  const stripped = digits.replace(/^0+/, '')
  const mis: { value: Q; misconception: MisconceptionId; feedback?: string }[] = []
  if (stripped.length < pl) mis.push({ value: dec(w * 10 ** stripped.length + Number(stripped), stripped.length), misconception: 'NUL_IGNORERES', feedback: `Nullet holder pladsen! ${f(target)} har ${digits[0]} tiendedele.` })
  return {
    ...base(p, 'd-byg'),
    prompt: `Lav ${f(target)} i positionstavlen`,
    speak: `Lav ${decimalTilOrd(target)} i positionstavlen.`,
    support: 'concrete',
    response: { kind: 'build', board: 'placevalue', target, wholeDigits, places: pl, misconceptions: mis },
    proof: { type: 'placevalue', value: target, wholeDigits, places: pl },
    explanation: `${f(target)} = ${w} hele, ${digits.split('').map((d, i) => `${d} ${['tiendedele', 'hundrededele', 'tusindedele'][i]}`).join(', ')}.`,
    hints: {
      nudge: 'Hvilket ciffer står lige efter kommaet? Hvilken kolonne hører det til?',
      visual: { text: 'Kolonnerne efter kommaet: tiendedele, hundrededele, tusindedele.', visual: { type: 'placevalue', value: q(0), wholeDigits, places: pl } },
      worked: { intro: 'Eksempel', steps: ['2,07: 2 hele.', '0 tiendedele – nullet holder pladsen.', '7 hundrededele.'], visual: { type: 'placevalue', value: dec(207, 2), wholeDigits: 1, places: 2 } },
    },
  }
}

export const genMere: Generator = (p) => {
  const rng = createRng(p.seed)
  const stepPl = p.level >= 2 && rng.chance(0.5) ? 2 : 1
  const step = dec(1, stepPl)
  const minus = p.level >= 3 && rng.chance(0.4)
  // vælg tal så der sker en veksling (3,95 + 0,1 = 4,05)
  let start: Q
  if (stepPl === 1) start = minus ? dec(rng.int(1, 9) * 100 + rng.int(0, 0) + rng.int(1, 9), 2) : dec(rng.int(1, 9) * 100 + 90 + rng.int(1, 9), 2)
  else start = minus ? dec(rng.int(1, 9) * 100 + rng.int(1, 9) * 10, 2) : dec(rng.int(1, 9) * 100 + rng.int(1, 9) * 10 + 9, 2)
  const right = minus ? sub(start, step) : add(start, step)
  const su = toUnits(start, 2)
  const ds: ChoiceSpec[] = []
  // TO_HELE_TAL: "3,95 + 0,1 = 3,105" (lægger 10 til tallet efter kommaet)
  const w = Math.floor(su / 100)
  const fr = su % 100
  if (!minus) {
    if (stepPl === 1) {
      ds.push({ label: `${w},${fr + 10}`, misconception: 'TO_HELE_TAL', feedback: `Efter kommaet er det ikke ${fr} og ${fr + 10}. ${fr / 10 >= 9 ? '10 tiendedele veksles til 1 hel.' : ''}` })
      ds.push({ label: f(add(start, dec(1, 2))), misconception: 'PLADS_FORKERT', feedback: '0,1 er én tiendedel – ikke én hundrededel.' })
      ds.push({ label: f(add(start, q(1))), misconception: 'PLADS_FORKERT', feedback: '0,1 er én tiendedel – ikke én hel.' })
    } else {
      ds.push({ label: `${w},${fr}1`, misconception: 'TO_HELE_TAL', feedback: 'Vi skriver ikke bare et 1-tal bagpå. 10 hundrededele veksles til 1 tiendedel.' })
      ds.push({ label: f(add(start, dec(1, 1))), misconception: 'PLADS_FORKERT', feedback: '0,01 er én hundrededel – ikke én tiendedel.' })
      ds.push({ label: `${w},${fr + 1 >= 100 ? fr - 9 : fr + 1 - 10}`.replace(',-', ',0'), misconception: 'TO_HELE_TAL' })
    }
  } else {
    ds.push({ label: f(sub(start, dec(stepPl === 1 ? 1 : 10, 2))), misconception: 'PLADS_FORKERT' })
    ds.push({ label: f(add(start, step)), misconception: 'PLADS_FORKERT', feedback: 'Mindre betyder, at tallet skal blive mindre.' })
    ds.push({ label: f(sub(start, q(1))), misconception: 'PLADS_FORKERT' })
  }
  const valid = ds.filter((d) => /^\d+,\d+$|^\d+$/.test(d.label))
  const choices = buildChoices(rng, { label: f(right) }, valid, 4)
  return {
    ...base(p, 'd-mere'),
    prompt: `Hvilket tal er ${f(step)} ${minus ? 'mindre' : 'mere'} end ${f(start)}?`,
    speak: `Hvilket tal er ${decimalTilOrd(step)} ${minus ? 'mindre' : 'mere'} end ${decimalTilOrd(start)}?`,
    visual: { type: 'placevalue', value: start, wholeDigits: 1, places: 2 },
    support: supportFor(p.level, 1, 2),
    response: { kind: 'choice', choices, columns: 2 },
    proof: { type: 'row', items: [{ type: 'placevalue', value: start, wholeDigits: 1, places: 2 }, { type: 'placevalue', value: right, wholeDigits: 1, places: 2 }], captions: [f(start), f(right)] },
    explanation: `${f(step)} er én ${stepPl === 1 ? 'tiendedel' : 'hundrededel'}. ${minus ? 'Vi tager én væk' : 'Vi lægger én til'} i den kolonne – og veksler, hvis det er nødvendigt.`,
    hints: {
      nudge: `Hvilken kolonne hører ${f(step)} til?`,
      visual: { text: 'Positionstavlen', visual: { type: 'placevalue', value: start, wholeDigits: 1, places: 2 } },
      worked: { intro: 'Eksempel', steps: ['3,95 + 0,1', '9 tiendedele + 1 tiendedel = 10 tiendedele.', '10 tiendedele veksles til 1 hel.', '3,95 + 0,1 = 4,05.'], visual: { type: 'placevalue', value: dec(405, 2), wholeDigits: 1, places: 2 } },
    },
  }
}

export const genCifferVaerdi: Generator = (p) => {
  const rng = createRng(p.seed)
  const pl = p.level >= 3 ? 3 : 2
  // vælg et tal og en decimalposition med et ciffer, der ikke findes andre steder i tallet
  let n = q(0)
  let s = ''
  let posOptions: { d: string; i: number }[] = []
  for (let tries = 0; posOptions.length === 0 && tries < 100; tries++) {
    n = randDec(rng, pl, 1, p.level >= 4 ? 99 : 9)
    s = f(n, pl)
    const fracPart = s.split(',')[1] ?? ''
    posOptions = fracPart.split('').map((d, i) => ({ d, i })).filter(({ d }) => d !== '0' && s.split(d).length === 2)
  }
  const wholeStr = s.split(',')[0] ?? '0'
  const pick = rng.pick(posOptions)
  const digit = Number(pick.d)
  const value = dec(digit, pick.i + 1)
  const ds: ChoiceSpec[] = [
    { label: f(dec(digit, pick.i === 0 ? 2 : pick.i)), misconception: 'PLADS_FORKERT' },
    { label: String(digit), misconception: 'TO_HELE_TAL', feedback: `${digit} står efter kommaet, så det er ikke ${digit} hele.` },
    { label: f(dec(digit, pick.i + 2)), misconception: 'PLADS_FORKERT' },
    { label: String(digit * 10), misconception: 'TO_HELE_TAL' },
  ]
  const choices = buildChoices(rng, { label: f(value) }, ds, 4)
  return {
    ...base(p, 'd-ciffervaerdi'),
    prompt: `Hvad er cifferet ${digit} værd i ${s}?`,
    visual: { type: 'placevalue', value: n, wholeDigits: wholeStr.length, places: pl },
    support: supportFor(p.level, 1, 2),
    response: { kind: 'choice', choices, columns: 2 },
    proof: { type: 'placevalue', value: n, wholeDigits: wholeStr.length, places: pl },
    explanation: `${digit} står på ${['tiendedels', 'hundrededels', 'tusindedels'][pick.i]}-pladsen. Det er ${f(value)}.`,
    hints: {
      nudge: 'Hvilken kolonne står cifferet i?',
      visual: { text: 'Positionstavlen', visual: { type: 'placevalue', value: n, wholeDigits: wholeStr.length, places: pl } },
      worked: { intro: 'Eksempel', steps: ['I 3,47 står 7 på hundrededels-pladsen.', 'Så er 7 værd 7 hundrededele = 0,07.'], visual: { type: 'placevalue', value: dec(347, 2), wholeDigits: 1, places: 2 } },
    },
  }
}

// ───────────────────────── Sammenligning ─────────────────────────

/** Hvilken misforståelse afslører det at vælge d frem for c (c er rigtigt)? */
export function compareTag(c: Q, d: Q, ask: 'stoerst' | 'mindst'): MisconceptionId | null {
  const lc = places(c)
  const ld = places(d)
  const wc = Math.floor(c.n / c.d)
  const wd = Math.floor(d.n / d.d)
  // d er valgt som størst, men er mindre (eller omvendt)
  if (wc !== wd) {
    // forskellig heltalsdel: fx 1,95 vs 2,3 – ser decimaldelen som et helt tal
    const fc = lc ? toUnits(sub(c, q(wc)), lc) : 0
    const fd = ld ? toUnits(sub(d, q(wd)), ld) : 0
    if (ask === 'stoerst' ? fd > fc : fd < fc) return 'TO_HELE_TAL'
    return null
  }
  const fc = lc ? toUnits(sub(c, q(wc)), lc) : 0
  const fd = ld ? toUnits(sub(d, q(wd)), ld) : 0
  if (ask === 'stoerst') {
    // nul ignoreres: 0,05 læses som 0,5
    const fdStr = String(fd)
    if (ld > fdStr.length && gt(dec(fd, fdStr.length), c)) return 'NUL_IGNORERES'
    if (ld > lc && fd > fc) return 'LANGT_ER_STORT'
    if (ld < lc) return 'KORT_ER_STORT'
  } else {
    if (ld < lc && fd < fc) return 'LANGT_ER_STORT'
    if (ld > lc) return 'KORT_ER_STORT'
  }
  return null
}

/** Mængder af decimaltal designet til at fange misforståelser. */
function decimalSet(rng: Rng, level: number, n: number): Q[] {
  const templates: (() => Q[])[] = [
    // 0,5 vs 0,25 (LANGT_ER_STORT)
    () => {
      const t = rng.int(3, 9)
      const h = rng.int(11, t * 10 - 1)
      return [dec(t, 1), dec(h % 10 === 0 ? h + 1 : h, 2)]
    },
    // 0,4 vs 0,45 (KORT_ER_STORT)
    () => {
      const t = rng.int(1, 8)
      return [dec(t, 1), dec(t * 10 + rng.int(1, 9), 2)]
    },
    // 0,05 vs 0,5 vs 0,15 (NUL_IGNORERES)
    () => {
      const d = rng.int(2, 9)
      return [dec(d, 1), dec(d, 2), dec(10 + rng.int(1, 9), 2)]
    },
    // 0,12 vs 0,9 (LANGT_ER_STORT)
    () => {
      const t = rng.int(2, 9)
      return [dec(t, 1), dec(rng.int(10, t * 10 - 1) + 1, 2), dec(rng.int(1, t - 1) * 100 + rng.int(1, 99), 3)]
    },
  ]
  if (level >= 4)
    templates.push(() => {
      // 2,3 vs 1,95 (TO_HELE_TAL)
      const w = rng.int(2, 8)
      return [dec(w * 10 + rng.int(1, 5), 1), dec((w - 1) * 100 + rng.int(60, 99), 2), dec(w * 100 + rng.int(1, 9), 2)]
    })
  const pool: Q[] = []
  const tpl = level === 1 ? templates.slice(0, 2) : templates
  for (let tries = 0; pool.length < n && tries < 20; tries++) {
    for (const v of rng.pick(tpl)()) if (!pool.some((x) => eq(x, v))) pool.push(v)
  }
  return rng.shuffle(pool).slice(0, n)
}

export const genStoerst: Generator = (p) => {
  const rng = createRng(p.seed)
  const n = Math.min(4, p.level + 1)
  for (let tries = 0; tries < 200; tries++) {
    const set = decimalSet(rng, p.level, n)
    if (set.length < n) continue
    const ask = p.level >= 2 && rng.chance(0.4) ? 'mindst' : 'stoerst'
    const right = set.reduce((m, v) => (ask === 'stoerst' ? (gt(v, m) ? v : m) : lt(v, m) ? v : m))
    const tags = set.filter((v) => !eq(v, right)).map((v) => ({ v, tag: compareTag(right, v, ask) }))
    if (tags.some((t) => t.tag === null)) continue
    const choices = buildChoices(
      rng,
      { label: f(right), speak: decimalTilOrd(right) },
      tags.map((t) => ({ label: f(t.v), speak: decimalTilOrd(t.v), misconception: t.tag as MisconceptionId, feedback: feedbackFor(right, t.v, t.tag as MisconceptionId, ask) })),
      4,
    )
    const maxPl = Math.max(...set.map(places))
    return {
      ...base(p, 'd-stoerst'),
      prompt: ask === 'stoerst' ? 'Hvilket tal er størst?' : 'Hvilket tal er mindst?',
      support: 'abstract',
      visual: maxPl <= 2 && set.every((v) => lt(v, q(1))) ? gridsFor(set) : zoomFor(set, set.map(() => 'b')),
      response: { kind: 'choice', choices, columns: n === 4 ? 2 : n },
      proof: { type: 'row', items: [aligned(set, { places: maxPl }), zoomFor([right, ...set.filter((v) => !eq(v, right))])] },
      explanation: `Komma under komma, og fyld nuller på: ${set.map((v) => f(v, maxPl)).join(', ')}. Sammenlign ciffer for ciffer fra venstre.`,
      hints: {
        nudge: 'Hvad sker der, hvis du giver tallene lige mange decimaler?',
        visual: { text: 'Komma under komma.', visual: aligned(set, { places: maxPl }) },
        worked: {
          intro: 'Eksempel',
          steps: ['0,5 og 0,25', 'Fyld nul på: 0,50 og 0,25.', 'Tiendedele: 5 > 2.', 'Så er 0,5 størst – selvom 25 > 5.'],
          visual: { type: 'row', items: [{ type: 'grid100', filled: 50 }, { type: 'grid100', filled: 25 }], captions: ['0,50', '0,25'] },
        },
      },
      why: {
        question: `Hvorfor er ${f(right)} ${ask === 'stoerst' ? 'størst' : 'mindst'}?`,
        choices: rng.shuffle([
          { label: 'Fordi jeg sammenligner ciffer for ciffer fra kommaet, med lige mange decimaler', correct: true },
          { label: ask === 'stoerst' ? 'Fordi det har flest cifre' : 'Fordi det har færrest cifre', correct: false },
          { label: 'Fordi det sidste ciffer er størst', correct: false },
        ]),
      },
    }
  }
  throw new Error('genStoerst: kunne ikke lave en gyldig opgave')
}

function feedbackFor(right: Q, d: Q, tag: MisconceptionId, ask: 'stoerst' | 'mindst'): string {
  const pl = Math.max(places(right), places(d))
  const word = ask === 'stoerst' ? 'større' : 'mindre'
  switch (tag) {
    case 'LANGT_ER_STORT':
      return `${f(d)} har flere cifre, men det gør det ikke ${word === 'større' ? 'større' : 'mindre'}. Med lige mange decimaler: ${f(right, pl)} og ${f(d, pl)}.`
    case 'KORT_ER_STORT':
      return `Fyld nul på: ${f(d, pl)} og ${f(right, pl)}. Nu kan du sammenligne ciffer for ciffer.`
    case 'NUL_IGNORERES':
      return `${f(d)} er ${toUnits(d, pl)} hundrededele. Nullet holder pladsen – det er ikke ${f(dec(toUnits(d, pl), 1))}.`
    case 'TO_HELE_TAL':
      return 'Kig på de hele først! Delen efter kommaet er mindre end 1 hel.'
    default:
      return ''
  }
}

export const genTegnDecimal: Generator = (p) => {
  const rng = createRng(p.seed)
  const kind = rng.pick(['long', 'short', 'zero', 'equal'] as const)
  let a: Q
  let b: Q
  let aStr: string
  let bStr: string
  if (kind === 'equal') {
    a = dec(rng.int(1, 9), 1)
    b = a
    aStr = f(a)
    bStr = f(b, 2)
  } else if (kind === 'zero') {
    const d = rng.int(2, 9)
    a = dec(d, 2)
    b = dec(d, 1)
    aStr = f(a)
    bStr = f(b)
  } else if (kind === 'long') {
    const t = rng.int(3, 9)
    a = dec(t, 1)
    const h = rng.int(11, t * 10 - 1)
    b = dec(h % 10 === 0 ? h + 1 : h, 2)
    aStr = f(a)
    bStr = f(b)
  } else {
    const t = rng.int(1, 8)
    a = dec(t, 1)
    b = dec(t * 10 + rng.int(1, 9), 2)
    aStr = f(a)
    bStr = f(b)
  }
  if (p.level >= 3 && kind !== 'equal') {
    const w = q(rng.int(1, 9))
    a = add(a, w)
    b = add(b, w)
    aStr = f(a)
    bStr = f(b)
  }
  if (rng.chance(0.5)) {
    ;[a, b] = [b, a]
    ;[aStr, bStr] = [bStr, aStr]
  }
  const c = cmp(a, b)
  const right = c < 0 ? '<' : c > 0 ? '>' : '='
  const tagFor = (s: '<' | '>' | '='): MisconceptionId => {
    if (s === '=') return 'NUL_IGNORERES'
    if (right === '=') return places(s === '>' ? a : b) > places(s === '>' ? b : a) ? 'LANGT_ER_STORT' : 'KORT_ER_STORT'
    const chosenBig = s === '>' ? a : b
    const chosenSmall = s === '>' ? b : a
    return compareTag(chosenSmall, chosenBig, 'stoerst') ?? 'LANGT_ER_STORT'
  }
  const signs = ['<', '=', '>'] as const
  const choices: Choice[] = signs.map((s, i) => ({ id: `c${i}`, label: s, correct: s === right, misconception: s === right ? undefined : tagFor(s) }))
  const maxPl = Math.max(places(a), places(b), bStr.split(',')[1]?.length ?? 0, aStr.split(',')[1]?.length ?? 0)
  return {
    ...base(p, 'd-tegn'),
    prompt: `${aStr}  ?  ${bStr}`,
    speak: `Hvilket tegn skal stå mellem ${aStr} og ${bStr}?`,
    support: 'abstract',
    visual: zoomFor([a, b], ['a', 'b']),
    response: { kind: 'choice', choices, columns: 3, signs: true },
    proof: { type: 'row', items: [aligned([a, b], { places: maxPl }), zoomFor([a, b], ['a', 'b'])] },
    explanation: right === '=' ? `${aStr} og ${bStr} er det samme tal – et nul bagerst ændrer ikke værdien.` : `Med lige mange decimaler: ${f(a, maxPl)} ${right} ${f(b, maxPl)}. Den åbne side vender mod det største tal.`,
    hints: {
      nudge: 'Giv tallene lige mange decimaler. Hvad ser du så?',
      visual: { text: 'Komma under komma.', visual: aligned([a, b], { places: maxPl }) },
      worked: { intro: 'Eksempel', steps: ['0,4 ? 0,38', 'Fyld nul på: 0,40 og 0,38.', '40 hundrededele > 38 hundrededele.', '0,4 > 0,38.'], visual: aligned([dec(4, 1), dec(38, 2)], { places: 2 }) },
    },
  }
}

interface ErrorCase {
  mis: MisconceptionId
  claim: string
  correct: string
  wrong: { label: string; mis: MisconceptionId }[]
  proof: Visual
}

const NAVNE = ['Mikkel', 'Sara', 'Ali', 'Emma', 'Noah', 'Freja', 'Oskar', 'Ida'] as const

export const genFindFejlen: Generator = (p) => {
  const rng = createRng(p.seed)
  const navn = rng.pick(NAVNE)
  const cases: (() => ErrorCase)[] = [
    () => {
      const t = rng.int(3, 9)
      const h = rng.int(11, t * 10 - 1) + (rng.int(0, 0))
      const big = dec(t, 1)
      const small = dec(h % 10 === 0 ? h + 1 : h, 2)
      return {
        mis: 'LANGT_ER_STORT',
        claim: `${navn} siger: "${f(small)} er større end ${f(big)}."`,
        correct: `${navn} tror, at flere cifre giver et større tal. Men ${f(big)} = ${f(big, 2)}, og ${toUnits(big, 2)} hundrededele er mere end ${toUnits(small, 2)}.`,
        wrong: [
          { label: `${navn} har ret, fordi ${toUnits(small, 2)} er større end ${t}.`, mis: 'LANGT_ER_STORT' },
          { label: `${navn} har ret, fordi hundrededele er større end tiendedele.`, mis: 'KORT_ER_STORT' },
        ],
        proof: { type: 'row', items: [{ type: 'grid100', filled: toUnits(big, 2) }, { type: 'grid100', filled: toUnits(small, 2) }], captions: [f(big), f(small)] },
      }
    },
    () => {
      const t = rng.int(1, 8)
      const short = dec(t, 1)
      const long = dec(t * 10 + rng.int(1, 9), 2)
      return {
        mis: 'KORT_ER_STORT',
        claim: `${navn} siger: "${f(short)} er større end ${f(long)}, fordi tiendedele er større end hundrededele."`,
        correct: `${navn} glemmer, at ${f(short)} = ${f(short, 2)}. ${f(long)} har de samme tiendedele og ${toUnits(long, 2) % 10} hundrededele mere.`,
        wrong: [
          { label: `${navn} har ret – tal med færre cifre er altid størst.`, mis: 'KORT_ER_STORT' },
          { label: `${navn} tager fejl, fordi ${f(long)} har flest cifre, og så er det altid størst.`, mis: 'LANGT_ER_STORT' },
        ],
        proof: { type: 'row', items: [aligned([short, long], { places: 2 }), zoomFor([long, short], ['ok', 'b'])] },
      }
    },
    () => {
      const a = dec(rng.int(1, 9) * 10 + 9, 1)
      const b = dec(rng.int(2, 5), 1)
      const wrongSum = `${Math.floor(toUnits(a, 1) / 10) + 0},${(toUnits(a, 1) % 10) + toUnits(b, 1)}`
      return {
        mis: 'TO_HELE_TAL',
        claim: `${navn} regner: ${f(a)} + ${f(b)} = ${wrongSum}`,
        correct: `${navn} lægger tallene efter kommaet sammen, som om de var hele tal. Men ${(toUnits(a, 1) % 10) + toUnits(b, 1)} tiendedele = 1 hel og ${(toUnits(a, 1) % 10) + toUnits(b, 1) - 10} tiendedele. Svaret er ${f(add(a, b))}.`,
        wrong: [
          { label: `${navn} har ret, for ${(toUnits(a, 1) % 10)} + ${toUnits(b, 1)} = ${(toUnits(a, 1) % 10) + toUnits(b, 1)}.`, mis: 'TO_HELE_TAL' },
          { label: `${navn} skulle have skrevet ${f(add(a, dec(toUnits(b, 1), 2)))}.`, mis: 'PLADS_FORKERT' },
        ],
        proof: { type: 'aligned', rows: [a, b], places: 1, op: '+', result: add(a, b) },
      }
    },
    () => {
      const a = dec(rng.int(1, 4) * 100 + rng.int(11, 19), 2)
      const b = dec(rng.int(2, 8), 1)
      const au = toUnits(a, 2)
      const wrong = dec(au + toUnits(b, 1), 2)
      return {
        mis: 'HØJREJUSTERET',
        claim: `${navn} stiller op og regner: ${f(a)} + ${f(b)} = ${f(wrong)}`,
        correct: `${navn} har stillet tallene op fra højre. Komma skal stå under komma: ${f(b)} = ${f(b, 2)}. Svaret er ${f(add(a, b))}.`,
        wrong: [
          { label: `${navn} har ret – man stiller altid op, så sidste ciffer står under sidste ciffer.`, mis: 'HØJREJUSTERET' },
          { label: `${navn} skulle have lagt ${toUnits(b, 1)} til de hele.`, mis: 'PLADS_FORKERT' },
        ],
        proof: { type: 'aligned', rows: [a, b], places: 2, op: '+', result: add(a, b), wrongRows: [f(a), `  ${toUnits(b, 1)}`.padStart(f(a).length, ' ')] },
      }
    },
    () => {
      const d = rng.int(2, 9)
      return {
        mis: 'BRØK_KOMMA',
        claim: `${navn} siger: "0,${d} er det samme som 1/${d}."`,
        correct: `${navn} tror, cifferet efter kommaet er nævneren. Men 0,${d} = ${d} tiendedele = ${d}/10. Og 1/${d} = ${d === 2 ? '0,5' : d === 4 ? '0,25' : d === 5 ? '0,2' : d === 8 ? '0,125' : 'noget helt andet'}.`,
        wrong: [
          { label: `${navn} har ret – tallet efter kommaet er nævneren.`, mis: 'BRØK_KOMMA' },
          { label: `${navn} tager fejl: 0,${d} = ${d}/100.`, mis: 'PLADS_FORKERT' },
        ],
        proof: { type: 'doubleline', max: 1, denominator: 10, marks: [{ value: dec(d, 1), tone: 'ok' }, { value: q(1, d), tone: 'b' }] },
      }
    },
    () => {
      const d = rng.int(2, 9)
      return {
        mis: 'NUL_IGNORERES',
        claim: `${navn} siger: "0,0${d} og 0,${d} er lige store – nullet betyder ikke noget."`,
        correct: `Nullet holder pladsen. 0,0${d} er ${d} hundrededele, men 0,${d} er ${d} tiendedele = ${d * 10} hundrededele.`,
        wrong: [
          { label: `${navn} har ret – nuller betyder aldrig noget.`, mis: 'NUL_IGNORERES' },
          { label: `${navn} tager fejl, for 0,0${d} er størst, fordi det har flest cifre.`, mis: 'LANGT_ER_STORT' },
        ],
        proof: { type: 'row', items: [{ type: 'grid100', filled: d }, { type: 'grid100', filled: d * 10 }], captions: [`0,0${d}`, `0,${d}`] },
      }
    },
  ]
  const c = rng.pick(p.level === 1 ? cases.slice(0, 2) : cases)()
  const choices = buildChoices(rng, { label: c.correct }, c.wrong.map((w) => ({ label: w.label, misconception: w.mis })), 3)
  return {
    ...base(p, 'd-find-fejlen'),
    prompt: `${c.claim} Hvad tænker ${navn}, og hvorfor er det forkert?`,
    support: 'abstract',
    response: { kind: 'choice', choices, columns: 1 },
    proof: c.proof,
    explanation: c.correct,
    hints: {
      nudge: 'Prøv at tegne tallene – eller fyld nuller på.',
      visual: { text: 'Se beviset.', visual: c.proof },
      worked: { intro: 'Sådan tjekker du', steps: ['Stil komma under komma.', 'Fyld nuller på, så tallene har lige mange decimaler.', 'Sammenlign ciffer for ciffer fra venstre.'] },
    },
  }
}

// ───────────────────────── Ordne og tallinje ─────────────────────────

export const genOrdne: Generator = (p) => {
  const rng = createRng(p.seed)
  const n = p.level >= 3 ? 4 : 3
  for (let tries = 0; tries < 200; tries++) {
    const set = decimalSet(rng, p.level, n)
    if (set.length < n) continue
    const dir = p.level >= 3 && rng.chance(0.4) ? 'desc' : 'asc'
    const items = set.map((v, i) => ({ id: `i${i}`, label: f(v), speak: decimalTilOrd(v), value: v }))
    const right = [...items].sort((x, y) => (dir === 'asc' ? cmp(x.value, y.value) : cmp(y.value, x.value))).map((i) => i.id)
    // whole-number thinking: sortér efter decimaldelen som heltal
    const asInt = (v: Q): number => toUnits(v, places(v))
    const wn = [...items].sort((x, y) => (dir === 'asc' ? asInt(x.value) - asInt(y.value) : asInt(y.value) - asInt(x.value))).map((i) => i.id)
    const sh = [...items].sort((x, y) => (dir === 'asc' ? places(y.value) - places(x.value) || cmp(x.value, y.value) : places(x.value) - places(y.value) || cmp(y.value, x.value))).map((i) => i.id)
    const misorders = [
      ...(wn.join() !== right.join() ? [{ order: wn, misconception: 'LANGT_ER_STORT' as const }] : []),
      ...(sh.join() !== right.join() && sh.join() !== wn.join() ? [{ order: sh, misconception: 'KORT_ER_STORT' as const }] : []),
    ]
    if (misorders.length === 0) continue
    const sorted = [...set].sort(cmp)
    return {
      ...base(p, 'd-ordne'),
      prompt: dir === 'asc' ? 'Sortér fra mindst til størst' : 'Sortér fra størst til mindst',
      support: 'abstract',
      visual: zoomFor(sorted, sorted.map(() => 'b')),
      response: { kind: 'order', items, direction: dir, misorders },
      proof: { type: 'row', items: [aligned(sorted), zoomFor(sorted, sorted.map(() => 'ok'))] },
      explanation: 'Komma under komma og nuller på – så kan tallene sorteres ciffer for ciffer.',
      hints: {
        nudge: 'Hvilket tal har færrest tiendedele?',
        visual: { text: 'Komma under komma.', visual: aligned(set) },
        worked: { intro: 'Eksempel', steps: ['0,3 – 0,25 – 0,7', 'Med nuller: 0,30 – 0,25 – 0,70.', 'Sorteret: 0,25 – 0,3 – 0,7.'], visual: aligned([dec(25, 2), dec(3, 1), dec(7, 1)], { places: 2 }) },
      },
    }
  }
  throw new Error('genOrdne: ingen gyldig opgave')
}

export const genPlacerDecimal: Generator = (p) => {
  const rng = createRng(p.seed)
  let min = q(0)
  let max = q(1)
  let step = dec(1, 1)
  let target: Q
  let tolerance: Q
  let close: Q
  if (p.level === 1) {
    target = dec(rng.int(1, 9), 1)
    tolerance = dec(2, 2)
    close = dec(5, 2)
  } else if (p.level === 2) {
    target = dec(rng.int(11, 89), 2)
    tolerance = dec(2, 2)
    close = dec(5, 2)
  } else if (p.level === 3) {
    const w = rng.int(1, 8)
    min = q(w)
    max = q(w + 1)
    target = add(q(w), dec(rng.int(11, 89), 2))
    tolerance = dec(2, 2)
    close = dec(5, 2)
  } else {
    const t = rng.int(0, 9)
    min = dec(t, 1)
    max = dec(t + 1, 1)
    step = dec(1, 2)
    target = add(min, dec(rng.int(11, 89), 3))
    tolerance = dec(2, 3)
    close = dec(5, 3)
  }
  if (toUnits(target, places(target)) % 10 === 0 && places(target) > 1) target = add(target, dec(1, places(target)))
  return {
    ...base(p, 'd-placer'),
    prompt: `Placér ${f(target)} på tallinjen`,
    support: 'picture',
    response: { kind: 'numberline', min, max, step, labelEvery: 5, target, tolerance, closeTolerance: close, marker: 'pin' },
    proof: { type: 'zoomline', min, max, marks: [{ value: target, tone: 'ok', label: f(target) }], zoomTo: { min: truncTo(target, places(step)), max: add(truncTo(target, places(step)), step) } },
    explanation: `${f(target)} ligger mellem ${f(truncTo(target, places(step)))} og ${f(add(truncTo(target, places(step)), step))}.`,
    hints: {
      nudge: `Hvilke to streger ligger ${f(target)} imellem?`,
      visual: { text: 'Zoom ind på intervallet.', visual: { type: 'zoomline', min, max, marks: [], zoomTo: { min: truncTo(target, places(step)), max: add(truncTo(target, places(step)), step) } } },
      worked: { intro: 'Eksempel', steps: ['0,47 ligger mellem 0,4 og 0,5.', '0,45 er midt imellem.', '0,47 er lidt efter midten.'], visual: { type: 'zoomline', min: q(0), max: q(1), marks: [{ value: dec(47, 2), tone: 'ok', label: '0,47' }], zoomTo: { min: dec(4, 1), max: dec(5, 1) } } },
    },
  }
}

export const genMidt: Generator = (p) => {
  const rng = createRng(p.seed)
  const pl = p.level >= 3 ? 2 : 1
  const w = p.level >= 2 ? rng.int(0, 5) : 0
  const a = pl === 1 ? add(q(w), dec(rng.int(1, 8), 1)) : add(q(w), dec(rng.int(11, 88), 2))
  const b = add(a, dec(1, pl))
  const m = mid(a, b)
  const au = toUnits(a, pl)
  const bu = toUnits(b, pl)
  const ds: ChoiceSpec[] = [
    { label: 'Der er ingen tal imellem', misconception: 'INGEN_IMELLEM', feedback: `Zoom ind! Mellem ${f(a)} og ${f(b)} ligger fx ${f(m)}.` },
    { label: f(add(a, b)), misconception: 'TO_HELE_TAL', feedback: 'Det er summen. Midt imellem ligger mellem de to tal.' },
    { label: f(dec(au * 10 + 5, pl + 2)), misconception: 'PLADS_FORKERT', feedback: 'Det tal er alt for lille. Se på tallinjen.' },
    { label: f(dec(bu * 10 + 5, pl + 1)), misconception: 'LANGT_ER_STORT', feedback: `${f(dec(bu * 10 + 5, pl + 1))} ligger efter ${f(b)} – ikke imellem.` },
  ]
  const choices = buildChoices(rng, { label: f(m) }, ds, 4)
  return {
    ...base(p, 'd-midt'),
    prompt: `Hvilket tal ligger midt imellem ${f(a)} og ${f(b)}?`,
    support: 'abstract',
    visual: { type: 'zoomline', min: truncTo(a, 0), max: add(truncTo(a, 0), q(1)), marks: [{ value: a, tone: 'a', label: f(a) }, { value: b, tone: 'b', label: f(b) }] },
    response: { kind: 'choice', choices, columns: 2 },
    proof: { type: 'zoomline', min: truncTo(a, pl - 1), max: add(truncTo(a, pl - 1), dec(1, pl - 1)), marks: [{ value: a, tone: 'a', label: f(a) }, { value: m, tone: 'ok', label: f(m) }, { value: b, tone: 'b', label: f(b) }], zoomTo: { min: a, max: b } },
    explanation: `Zoom ind: mellem ${f(a)} og ${f(b)} deles der i 10 nye dele. Den midterste er ${f(m)}.`,
    hints: {
      nudge: `Prøv at skrive ${f(a)} og ${f(b)} med én decimal mere.`,
      visual: { text: 'Zoom ind på intervallet.', visual: { type: 'zoomline', min: a, max: b, marks: [] } },
      worked: { intro: 'Eksempel', steps: ['Mellem 0,3 og 0,4.', 'Skriv dem som 0,30 og 0,40.', 'Midt imellem: 0,35.'], visual: { type: 'zoomline', min: dec(3, 1), max: dec(4, 1), marks: [{ value: dec(35, 2), tone: 'ok', label: '0,35' }] } },
    },
    why: {
      question: `Hvor mange tal ligger der mellem ${f(a)} og ${f(b)}?`,
      choices: [
        { label: 'Uendeligt mange – man kan altid zoome ind igen', correct: true },
        { label: 'Ingen', correct: false },
        { label: 'Præcis 9', correct: false },
      ],
    },
  }
}

export const genTaettest: Generator = (p) => {
  const rng = createRng(p.seed)
  // tættest på 1: mål = 1 - lille afstand med to decimaler
  const right = dec(100 - rng.int(1, 4), 2) // 0,96..0,99
  const ds: ChoiceSpec[] = [
    { label: f(dec(rng.int(5, 9), 1)), misconception: 'KORT_ER_STORT', feedback: 'Fyld nul på og sammenlign afstanden til 1,00.' },
    { label: f(add(q(1), dec(rng.int(1, 3), 1))), misconception: 'TO_HELE_TAL', feedback: 'Tal over 1 kan også være tæt på 1 – men se, hvor langt der er.' },
    { label: f(dec(rng.int(90, 98) + 900 - 900, 3)), misconception: 'LANGT_ER_STORT', feedback: 'Flere cifre gør ikke tallet tættere på 1. Se på tiendedelene.' },
  ]
  const choices = buildChoices(rng, { label: f(right) }, ds, 4)
  const vals = choices.map((c) => c.label)
  return {
    ...base(p, 'd-taettest'),
    prompt: 'Hvilket tal ligger tættest på 1?',
    support: 'abstract',
    response: { kind: 'choice', choices, columns: 2 },
    proof: { type: 'zoomline', min: q(0), max: q(2), marks: vals.map((v) => ({ value: parseLoose(v), tone: v === f(right) ? 'ok' : 'b', label: v })), zoomTo: { min: dec(9, 1), max: q(1) } },
    explanation: `${f(right)} mangler kun ${f(sub(q(1), right))} i at være 1.`,
    hints: {
      nudge: 'Hvor meget mangler hvert tal i at blive 1?',
      visual: { text: 'Se tallene på tallinjen.', visual: { type: 'zoomline', min: q(0), max: q(2), marks: vals.map((v) => ({ value: parseLoose(v), label: v })) } },
      worked: { intro: 'Eksempel', steps: ['0,9 mangler 0,1 = 0,10.', '0,98 mangler 0,02.', '0,02 < 0,10, så 0,98 er tættest på 1.'] },
    },
  }
}

function parseLoose(s: string): Q {
  const [w = '0', fr = ''] = s.split(',')
  return dec(Number(w.replace(/\./g, '')) * 10 ** fr.length + (fr ? Number(fr) : 0), fr.length)
}

// ───────────────────────── Plus og minus ─────────────────────────

/** Fejlsvar for "højrejusteret" opstilling: cifrene lægges sammen som heltal, kommaet efter det længste. */
function rightAligned(a: Q, b: Q, op: '+' | '−'): Q | null {
  const pa = places(a)
  const pb = places(b)
  if (pa === pb) return null
  const ia = toUnits(a, pa)
  const ib = toUnits(b, pb)
  const r = op === '+' ? ia + ib : ia - ib
  if (r < 0) return null
  return dec(r, Math.max(pa, pb))
}

/** Fejlsvar "to hele tal": hele + hele og decimaldel + decimaldel som heltal (kun samme antal decimaler). */
function twoWholes(a: Q, b: Q, op: '+' | '−'): Q | null {
  const pa = places(a)
  const pb = places(b)
  const pl = Math.max(pa, pb)
  const wa = Math.floor(a.n / a.d)
  const wb = Math.floor(b.n / b.d)
  const fa = toUnits(sub(a, q(wa)), pa)
  const fb = toUnits(sub(b, q(wb)), pb)
  const w = op === '+' ? wa + wb : wa - wb
  const fr = op === '+' ? fa + fb : fa - fb
  if (fr < 0 || w < 0 || pa !== pb) return null
  if (String(fr).length <= pl) return null // ingen forskel fra korrekt
  return dec(w * 10 ** String(fr).length + fr, String(fr).length)
}

function addSubTask(p: Parameters<Generator>[0], activity: string, shop: boolean): Task {
  const rng = createRng(p.seed)
  let a: Q
  let b: Q
  let op: '+' | '−' = '+'
  const kind = p.level === 1 ? 'carry' : p.level === 2 ? rng.pick(['carry', 'mixedLen'] as const) : rng.pick(['carry', 'mixedLen', 'sub'] as const)
  if (kind === 'carry') {
    a = dec(rng.int(1, 9) * 10 + rng.int(5, 9), 1)
    b = dec(rng.int(0, 2) * 10 + rng.int(2, 9), 1)
    if (toUnits(a, 1) % 10 + toUnits(b, 1) % 10 < 10) b = add(b, dec(5, 1))
  } else if (kind === 'mixedLen') {
    a = dec(rng.int(1, 9) * 100 + rng.int(11, 99), 2)
    b = dec(rng.int(1, 9), 1)
    if (rng.chance(0.5)) [a, b] = [b, a]
  } else {
    op = '−'
    a = dec(rng.int(3, 9) * 100 + rng.int(11, 99), 2)
    b = dec(rng.int(1, 2) * 10 + rng.int(1, 9), 1)
  }
  if (shop) {
    // butikken bruger altid kroner med to decimaler
    a = dec(toUnits(a, 2) + (p.level >= 2 ? 1000 * rng.int(0, 2) : 0), 2)
  }
  const result = op === '+' ? add(a, b) : sub(a, b)
  const mis: { value: Q; misconception: MisconceptionId; feedback?: string }[] = []
  const ra = rightAligned(a, b, op)
  if (ra && !eq(ra, result)) mis.push({ value: ra, misconception: 'HØJREJUSTERET', feedback: `Komma under komma! ${f(b)} = ${f(b, Math.max(places(a), places(b)))}.` })
  const tw = twoWholes(a, b, op)
  if (tw && !eq(tw, result)) mis.push({ value: tw, misconception: 'TO_HELE_TAL', feedback: 'Tiendedele over 10 skal veksles til en hel.' })
  const maxPl = Math.max(places(a), places(b), places(result))
  const vare1 = rng.pick(['en sodavand', 'et viskelæder', 'en kage', 'et blad', 'en pakke tyggegummi', 'en blyant'])
  const vare2 = rng.pick(['et æble', 'en banan', 'en lineal', 'et klistermærke'])
  const prompt = shop
    ? op === '+'
      ? `Du køber ${vare1} til ${f(a, 2)} kr. og ${vare2} til ${f(b, 2)} kr. Hvad koster det i alt?`
      : `Du har ${f(a, 2)} kr. og køber ${vare1} til ${f(b, 2)} kr. Hvor mange penge har du tilbage?`
    : `Regn: ${f(a)} ${op} ${f(b)}`
  return {
    ...base(p, activity),
    prompt,
    support: shop ? 'concrete' : supportFor(p.level, 1, 2),
    visual: shop ? { type: 'row', items: [{ type: 'money', ore: toUnits(a, 2) }, { type: 'money', ore: toUnits(b, 2) }] } : aligned([a, b], { op, places: maxPl }),
    response: { kind: 'input', answer: result, unit: shop ? 'kr.' : undefined, misconceptions: mis },
    proof: { type: 'row', items: [aligned([a, b], { op, result, places: maxPl }), { type: 'money', ore: Math.max(0, toUnits(result, 2)) }] },
    explanation: `Komma under komma, fyld nuller på: ${f(a, maxPl)} ${op} ${f(b, maxPl)} = ${f(result, maxPl)}.`,
    hints: {
      nudge: 'Stil kommaerne under hinanden. Hvor mange decimaler skal begge tal have?',
      visual: { text: 'Komma under komma.', visual: aligned([a, b], { op, places: maxPl }) },
      worked: {
        intro: 'Eksempel',
        steps: ['1,15 + 0,5', 'Fyld nul på: 1,15 + 0,50.', 'Hundrededele: 5 + 0 = 5. Tiendedele: 1 + 5 = 6. Hele: 1.', 'Resultat: 1,65.'],
        visual: { type: 'aligned', rows: [dec(115, 2), dec(5, 1)], places: 2, op: '+', result: dec(165, 2) },
      },
    },
  }
}

export const genPlusMinus: Generator = (p) => addSubTask(p, 'd-plus-minus', false)
export const genButikRegn: Generator = (p) => addSubTask(p, 'd-butik-regn', true)

// ───────────────────────── Afrunding og overslag ─────────────────────────

export const genAfrund: Generator = (p) => {
  const rng = createRng(p.seed)
  const toWhole = p.level >= 2 && rng.chance(0.5)
  let n: Q
  if (toWhole && p.level >= 3 && rng.chance(0.5)) {
    // kædefælde: 3,48 → (3,5) → 4
    n = dec(rng.int(1, 9) * 100 + 40 + rng.int(5, 9), 2)
  } else n = dec(rng.int(1, 9) * 100 + rng.int(11, 99), 2)
  if (toUnits(n, 2) % 10 === 0) n = add(n, dec(3, 2))
  const target = toWhole ? 0 : 1
  const right = roundTo(n, target)
  const ds: ChoiceSpec[] = [
    { label: f(truncTo(n, target)), misconception: 'AFRUNDING_TRUNKERER', feedback: 'At skære cifre af er ikke det samme som at afrunde. Hvilket nabotal er tættest?' },
    { label: f(roundTo(n, target + 1)), misconception: 'PLADS_FORKERT', feedback: toWhole ? 'Vi skal afrunde til et helt tal.' : 'Vi skal afrunde til én decimal.' },
    { label: f(roundTo(roundTo(n, 1), 0)), misconception: 'KÆDE_AFRUNDING' },
    { label: f(add(truncTo(n, target), dec(1, target)) ), misconception: 'AFRUNDING_TRUNKERER' },
  ]
  const lo = truncTo(n, target)
  const hi = add(lo, dec(1, target))
  const choices = buildChoices(rng, { label: f(right) }, ds, 3)
  return {
    ...base(p, 'd-afrund'),
    prompt: `Afrund ${f(n)} til nærmeste ${toWhole ? 'hele tal' : 'tiendedel'}`,
    support: 'abstract',
    response: { kind: 'choice', choices, columns: 3 },
    proof: { type: 'zoomline', min: lo, max: hi, marks: [{ value: lo, label: f(lo) }, { value: n, tone: 'a', label: f(n) }, { value: hi, label: f(hi) }, { value: mid(lo, hi), tone: 'c', label: 'midt' }] },
    explanation: `${f(n)} ligger mellem ${f(lo)} og ${f(hi)}. Det er tættest på ${f(right)}.`,
    hints: {
      nudge: 'Hvilke to nabotal ligger tallet imellem?',
      visual: { text: 'Tallinjen mellem nabotallene.', visual: { type: 'zoomline', min: lo, max: hi, marks: [{ value: n, tone: 'a', label: f(n) }] } },
      worked: { intro: 'Eksempel', steps: ['2,67 ligger mellem 2,6 og 2,7.', 'Midten er 2,65.', '2,67 er efter midten, så 2,67 ≈ 2,7.'] },
    },
  }
}

export const genOverslag: Generator = (p) => {
  const rng = createRng(p.seed)
  const a = dec(rng.int(1, 9) * 100 + rng.int(85, 99), 2) // fx 4,95
  const b = dec(rng.int(1, 5) * 10 + rng.int(1, 3), 1) // fx 2,1
  const est = add(roundTo(a, 0), roundTo(b, 0))
  const ds: ChoiceSpec[] = [
    { label: f(add(truncTo(a, 0), truncTo(b, 0))), misconception: 'AFRUNDING_TRUNKERER', feedback: `${f(a)} er næsten ${f(roundTo(a, 0))} – ikke ${f(truncTo(a, 0))}.` },
    { label: f(q(toUnits(a, 2) + toUnits(b, 1))), misconception: 'TO_HELE_TAL' },
    { label: f(add(est, q(10))), misconception: 'PLADS_FORKERT' },
  ]
  const choices = buildChoices(rng, { label: `ca. ${f(est)}` }, ds.map((d) => ({ ...d, label: `ca. ${d.label}` })), 4)
  return {
    ...base(p, 'd-overslag'),
    prompt: `Lav et overslag: ${f(a)} + ${f(b)} er cirka …`,
    support: 'abstract',
    response: { kind: 'choice', choices, columns: 2 },
    proof: { type: 'row', items: [{ type: 'zoomline', min: truncTo(a, 0), max: add(truncTo(a, 0), q(1)), marks: [{ value: a, tone: 'a', label: f(a) }] }, { type: 'zoomline', min: truncTo(b, 0), max: add(truncTo(b, 0), q(1)), marks: [{ value: b, tone: 'b', label: f(b) }] }] },
    explanation: `${f(a)} ≈ ${f(roundTo(a, 0))} og ${f(b)} ≈ ${f(roundTo(b, 0))}. Så er summen cirka ${f(est)}.`,
    hints: {
      nudge: 'Afrund hvert tal til nærmeste hele først.',
      visual: { text: 'Hvor ligger tallene?', visual: { type: 'zoomline', min: q(0), max: q(10), marks: [{ value: a, label: f(a) }, { value: b, label: f(b) }] } },
      worked: { intro: 'Eksempel', steps: ['3,98 + 1,2', '3,98 ≈ 4 og 1,2 ≈ 1.', 'Overslag: 4 + 1 = 5.'] },
    },
  }
}

// ───────────────────────── Oversæt mellem repræsentationer ─────────────────────────

type Repr = 'decimal' | 'broek' | 'kvadrat' | 'penge' | 'meter'

export const genOversaet: Generator = (p) => {
  const rng = createRng(p.seed)
  const u = rng.pick([rng.int(1, 9), rng.int(1, 9) * 10, rng.int(11, 99)])
  const v = dec(u, 2)
  const reprs: Repr[] = ['decimal', 'broek', 'kvadrat', 'penge', 'meter']
  const from = rng.pick(reprs)
  const to: Repr = rng.pick(reprs.filter((r) => r !== from))
  const show = (x: number, r: Repr): { label: string; visual?: Visual } => {
    const val = dec(x, 2)
    switch (r) {
      case 'decimal':
        return { label: f(val) }
      case 'broek':
        return { label: `${x}/100` }
      case 'kvadrat':
        return { label: '', visual: { type: 'grid100', filled: x } }
      case 'penge':
        return { label: `${x} øre` }
      case 'meter':
        return { label: `${x} cm` }
    }
  }
  const promptOf: Record<Repr, string> = {
    decimal: `Tallet ${f(v)}`,
    broek: `Brøken ${u}/100`,
    kvadrat: 'Kvadratet',
    penge: `${f(v, 2)} kr.`,
    meter: `${f(v)} m`,
  }
  const toWord: Record<Repr, string> = { decimal: 'decimaltal', broek: 'brøk', kvadrat: 'kvadrat', penge: 'beløb i øre', meter: 'længde i cm' }
  // distraktorer: fejl-værdier
  const alt: { x: number; mis: MisconceptionId }[] = []
  if (u < 10) alt.push({ x: u * 10, mis: 'NUL_IGNORERES' })
  if (u % 10 === 0) alt.push({ x: u / 10, mis: 'PLADS_FORKERT' })
  const rev = (u % 10) * 10 + Math.floor(u / 10)
  if (rev !== u && rev > 0 && rev < 100) alt.push({ x: rev, mis: 'PLADS_FORKERT' })
  alt.push({ x: 100 - u, mis: 'DEL_DEL' })
  if (u > 1 && u < 50) alt.push({ x: Math.max(1, Math.min(99, u + 10)), mis: 'PLADS_FORKERT' })
  const ds = alt.filter((a) => a.x > 0 && a.x < 100 && a.x !== u).map((a) => ({ ...show(a.x, to), misconception: a.mis }))
  const choices = buildChoices(rng, show(u, to), ds, 4)
  const fromShow = show(u, from)
  return {
    ...base(p, 'd-oversaet'),
    prompt: `${promptOf[from]} – hvilket ${toWord[to]} passer?`,
    visual: from === 'kvadrat' ? fromShow.visual : from === 'penge' ? { type: 'money', ore: u } : from === 'meter' ? { type: 'tape', cm: u, maxCm: 100 } : undefined,
    support: 'concrete',
    response: { kind: 'choice', choices, columns: 2 },
    proof: { type: 'row', items: [{ type: 'grid100', filled: u }, { type: 'money', ore: u }, { type: 'tape', cm: u, maxCm: 100 }], captions: [`${f(v)} = ${u}/100`, `${u} øre`, `${u} cm`] },
    explanation: `${f(v)} = ${u}/100 = ${u} felter i kvadratet = ${u} øre = ${u} cm.`,
    hints: {
      nudge: 'Hvor mange hundrededele er det?',
      visual: { text: 'Hundredekvadratet', visual: { type: 'grid100', filled: u } },
      worked: { intro: 'Eksempel', steps: ['0,35 = 35 hundrededele.', '= 35/100 = 35 felter.', '= 35 øre (af en krone) = 35 cm (af en meter).'] },
    },
  }
}

export { formatKr }

// ───────────────────────── Op til 1 ─────────────────────────

export const genOpTil1: Generator = (p) => {
  const rng = createRng(p.seed)
  let pl: 1 | 2
  let u: number
  if (p.level === 1) {
    pl = 1
    u = rng.int(1, 9)
  } else if (p.level <= 3) {
    pl = 2
    do u = rng.int(11, 89)
    while (u % 10 === 0)
  } else {
    // blandet: 0,4 / 0,07 / 0,65 – nul-fælden og forskellige længder
    const k = rng.pick(['tiendedel', 'nul', 'hundrededel'] as const)
    pl = k === 'tiendedel' ? 1 : 2
    u = k === 'tiendedel' ? rng.int(1, 9) : k === 'nul' ? rng.int(1, 9) : rng.int(11, 89)
    if (k === 'hundrededel' && u % 10 === 0) u += 5
  }
  const x = dec(u, pl)
  const answer = sub(q(1), x)
  const cells = toUnits(x, 2)
  const mis: { value: Q; misconception: MisconceptionId; feedback?: string }[] = []
  if (pl === 2 && u >= 10) {
    // ti-makker på hvert ciffer: 0,37 → 0,73
    const t = Math.floor(u / 10)
    const e = u % 10
    const each = dec((10 - t) * 10 + (10 - e), 2)
    if (!eq(each, answer)) mis.push({ value: each, misconception: 'TO_HELE_TAL', feedback: `Cifrene kan ikke regnes hver for sig. Tjek: ${f(x)} + ${f(each)} = ${f(add(x, each))} – det er mere end 1.` })
  }
  if (pl === 2 && u < 10) {
    // 0,07 → 0,3 (overser nullet) og 0,93
    const zero = dec(10 - u, 1)
    if (!eq(zero, answer)) mis.push({ value: zero, misconception: 'NUL_IGNORERES', feedback: `${f(x)} er ${u} hundrededel${u === 1 ? '' : 'e'} – ikke ${u} tiendedele.` })
  }
  const place = dec(toUnits(answer, pl), pl + 1)
  if (!eq(place, answer)) mis.push({ value: place, misconception: 'PLADS_FORKERT', feedback: `Svaret skal være ${pl === 1 ? 'tiendedele' : 'hundrededele'}. Brug kvadratet: en hel er ${pl === 1 ? '10 tiendedele' : '100 hundrededele'}.` })
  const whole = q(toUnits(answer, pl))
  if (!eq(whole, answer)) mis.push({ value: whole, misconception: 'ENHED_FORKERT', feedback: `Svaret er en del af 1 – det skal være mindre end 1.` })
  const viz: Visual = pl === 1 ? { type: 'bar10', filled: u } : { type: 'grid100', filled: cells }
  const ex = eq(x, dec(25, 2)) ? { a: '0,4', b: '0,6', s: ['0,4 + ? = 1', '1 = 10 tiendedele. 4 er farvet.', '10 − 4 = 6 tiendedele = 0,6.'] } : { a: '0,25', b: '0,75', s: ['0,25 + ? = 1', '1 = 100 hundrededele. 25 er farvet.', '100 − 25 = 75 hundrededele = 0,75.'] }
  return {
    ...base(p, 'd-op-til-1'),
    prompt: `Hvad mangler op til 1?  ${f(x)} + ? = 1`,
    support: p.level === 1 ? 'concrete' : p.level === 2 ? 'picture' : 'abstract',
    visual: viz,
    response: { kind: 'input', answer, misconceptions: mis },
    proof: { type: 'row', items: [pl === 1 ? { type: 'bar10', filled: u } : { type: 'grid100', filled: cells }, aligned([x, answer], { op: '+', result: q(1), places: pl })] },
    explanation:
      pl === 1
        ? `1 = 10 tiendedele. ${f(x)} er ${u} tiendedele, så der mangler ${10 - u} tiendedele = ${f(answer)}.`
        : `1 = 100 hundrededele. ${f(x)} er ${cells} hundrededele, så der mangler ${100 - cells} hundrededele = ${f(answer)}.`,
    hints: {
      nudge: pl === 1 ? 'Hvor mange tiendedele er en hel? Hvor mange mangler?' : 'Hvor mange hvide felter er der i hundredekvadratet?',
      visual: { text: pl === 1 ? 'Tæl de tomme felter.' : 'Tæl de hvide felter – brug rækkerne med 10.', visual: { type: 'grid100', filled: cells } },
      worked: { intro: `Eksempel: ${ex.a} + ${ex.b} = 1`, steps: ex.s },
    },
  }
}
