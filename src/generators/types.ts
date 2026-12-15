import type { Q } from '../core/q'
import type { MisconceptionId } from '../core/misconceptions'

export type WorldId = 'smaa-tal' | 'brok-decimal'

/** CPA-trin: konkret → billedligt → abstrakt. Ved 'abstract' skjules visualiseringen bag "Vis mig". */
export type Support = 'concrete' | 'picture' | 'abstract'

export type IconName = 'aeble' | 'jordbaer' | 'fisk' | 'mariehoene' | 'blomst' | 'stjerne' | 'prik' | 'and'

export type Tone = 'a' | 'b' | 'c' | 'ok'

/** Beskrivelse af en visualisering. Tegnes af <Visual>. Ren data – kan gemmes og printes. */
export type Visual =
  | { type: 'objects'; count: number; icon: IconName; big?: boolean; spread?: boolean }
  | { type: 'tenframe'; count: number }
  | { type: 'dots'; count: number }
  | { type: 'towers'; values: number[]; labels?: boolean; highlight?: number }
  | { type: 'tensones'; value: number; focus?: 'tens' | 'ones' }
  | { type: 'hopline'; min: number; max: number; marks: { value: number; tone?: Tone; label?: string }[]; hop?: { from: number; to: number } }
  | { type: 'seesaw'; left: number; right: number; showNumbers?: boolean; sign?: '<' | '>' | '=' }
  | { type: 'mirror'; a: number; b: number }
  | { type: 'pairdance'; a: number; b: number; iconA: IconName; iconB: IconName; labels?: [string, string] }
  | { type: 'numeral'; value: number; tone?: Tone; colorDigits?: boolean }
  | { type: 'bar10'; filled: number }
  | { type: 'grid100'; filled: number; showPercent?: boolean }
  | { type: 'zoomline'; min: Q; max: Q; marks: { value: Q; tone?: Tone; label?: string }[]; zoomTo?: { min: Q; max: Q } }
  | { type: 'placevalue'; value: Q; wholeDigits: number; places: number }
  | { type: 'aligned'; rows: Q[]; places: number; op?: '+' | '−'; result?: Q; wrongRows?: string[] }
  | { type: 'money'; ore: number }
  | { type: 'tape'; cm: number; maxCm: number }
  | { type: 'doubleline'; max: number; denominator: number; marks: { value: Q; tone?: Tone }[] }
  | { type: 'fraction'; shape: 'pizza' | 'bar' | 'line'; n: number; d: number; unequal?: boolean; whole?: number }
  | { type: 'fractionwall'; rows: number[]; highlight?: { d: number; n: number; tone?: Tone }[]; showDecimals?: boolean }
  | { type: 'groups'; total: number; groups: number; highlight: number }
  | { type: 'row'; items: Visual[]; captions?: string[] }
  /** Et udsagn med tegn, fx "12 > 7" (tiere blå, enere orange) */
  | { type: 'statement'; a: number; sign: '<' | '>' | '='; b: number }
  /** Talsti: fliser i rækkefølge; null = den tomme flise med "?" */
  | { type: 'track'; items: (number | null)[] }

export interface Choice {
  id: string
  /** tekst på knappen (kan være tom, hvis visual bærer svaret) */
  label: string
  /** oplæsning af svaret */
  speak?: string
  visual?: Visual
  correct: boolean
  /** hvilken misforståelse et forkert valg afslører */
  misconception?: MisconceptionId
  /** specifik feedback for netop dette valg */
  feedback?: string
  /** ikon på knappen (Leonora kan ikke læse "Ja"/"Nej") */
  icon?: 'ja' | 'nej'
}

export interface OrderItem {
  id: string
  label: string
  speak?: string
  visual?: Visual
  value: Q
}

export type Response =
  | { kind: 'choice'; choices: Choice[]; columns?: number; signs?: boolean }
  | {
      kind: 'order'
      items: OrderItem[]
      direction: 'asc' | 'desc'
      /** kendte forkerte rækkefølger → misforståelse */
      misorders?: { order: string[]; misconception: MisconceptionId }[]
    }
  | {
      kind: 'numberline'
      min: Q
      max: Q
      /** afstand mellem streger */
      step: Q
      /** hvilke streger der får tal (hver k'te) */
      labelEvery: number
      target: Q
      /** inden for denne afstand = rigtigt */
      tolerance: Q
      /** inden for denne = "tæt på" (rigtigt for Leonora, delvise point for Frederik) */
      closeTolerance: Q
      /** frø eller markør */
      marker: 'frog' | 'pin'
      /** markøren hopper til nærmeste streg */
      snap?: boolean
      /** etiketter som brøker (n/d) i stedet for decimaltal */
      fractionLabels?: boolean
    }
  | {
      kind: 'input'
      answer: Q
      prefix?: string
      unit?: string
      /** kendte forkerte svar → misforståelse */
      misconceptions: { value: Q; misconception: MisconceptionId; feedback?: string }[]
    }
  | { kind: 'shade'; grid: 'bar10' | 'grid100' | 'tenframe'; target: number; misconceptions?: { value: number; misconception: MisconceptionId; feedback?: string }[] }
  | {
      kind: 'build'
      board: 'tensones' | 'placevalue'
      target: Q
      wholeDigits?: number
      places?: number
      misconceptions?: { value: Q; misconception: MisconceptionId; feedback?: string }[]
    }
  | { kind: 'pairing'; a: number; b: number; iconA: IconName; iconB: IconName; ask: 'flest' | 'faerrest'; bigA?: boolean }

export interface WorkedExample {
  /** kort intro, læses op */
  intro: string
  steps: string[]
  visual?: Visual
}

export interface Hints {
  /** trin 1: et spørgsmål der peger i den rigtige retning */
  nudge: string
  /** trin 2: en visuel hjælp */
  visual: { text: string; visual: Visual }
  /** trin 3: gennemregnet eksempel (med andre tal) */
  worked: WorkedExample
}

export interface WhyQuestion {
  question: string
  choices: { label: string; correct: boolean }[]
}

export interface Task {
  activity: string
  skill: string
  level: number
  seed: number
  /** instruktion (vises og læses op) */
  prompt: string
  /** oplæsning hvis den skal være anderledes end prompt (fx talord) */
  speak?: string
  /** stimulus-visualisering */
  visual?: Visual
  /** vises altid stort over visualiseringen (fx udsagnet "12 > 7"); skjules ikke af "Vis mig" */
  stimulus?: Visual
  support: Support
  response: Response
  /** visuelt bevis ved forkert svar */
  proof: Visual
  /** forklaring der ledsager beviset (generel – valg-specifik feedback har forrang) */
  explanation: string
  hints: Hints
  why?: WhyQuestion
}

export interface GenParams {
  seed: number
  /** 1 = lettest */
  level: number
  /** færdigheden opgaven laves til (styrer fx talområde) */
  skill: string
}

export type Generator = (p: GenParams) => Task
