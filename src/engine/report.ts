/** Tekster til mentoren: varighed, "sidst aktiv" og en besked til forældrene. Rene funktioner (testes). */
import { MISCONCEPTIONS } from '../core/misconceptions'
import { SKILLS_BY_ID } from '../skills'
import type { Profile, ProfileProgress, SessionLog } from '../storage/schema'
import { mastery, topMisconceptions } from './progression'

export function formatDuration(ms: number): string {
  const min = Math.round(ms / 60000)
  if (min < 1) return 'under 1 min.'
  if (min < 60) return `${min} min.`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `${h} t.` : `${h} t. ${m} min.`
}

const DAGE = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag']
const MDR = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december']

export function formatDate(t: number): string {
  const d = new Date(t)
  return `${DAGE[d.getDay()]} d. ${d.getDate()}. ${MDR[d.getMonth()]}`
}

export function formatRelative(t: number | null, now: number): string {
  if (!t) return 'Ikke i gang endnu'
  const days = Math.floor((startOfDay(now) - startOfDay(t)) / 86400000)
  if (days <= 0) return 'I dag'
  if (days === 1) return 'I går'
  if (days < 7) return `For ${days} dage siden`
  return formatDate(t)
}

function startOfDay(t: number): number {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** Besked til forældre om de seneste `days` dage. Ingen sammenligning med andre børn. */
export function parentMessage(profile: Profile, progress: ProfileProgress, sessions: SessionLog[], now: number, days = 7): string {
  const since = now - days * 86400000
  const mine = sessions.filter((s) => s.profileId === profile.id && s.end >= since).sort((a, b) => a.start - b.start)
  const lines: string[] = []
  lines.push(`Hej! Her er en lille status på ${profile.name}s matematik den seneste uge.`)
  if (mine.length === 0) {
    lines.push('', `${profile.name} har ikke øvet på siden i denne periode.`)
    return lines.join('\n')
  }
  const time = mine.reduce((s, x) => s + (x.end - x.start), 0)
  const correct = mine.reduce((s, x) => s + x.correct, 0)
  const total = mine.reduce((s, x) => s + x.total, 0)
  lines.push('', `${profile.name} har øvet ${mine.length} ${mine.length === 1 ? 'gang' : 'gange'} (i alt ${formatDuration(time)}) og løst ${correct} af ${total} opgaver i første forsøg.`)
  const titles = Array.from(new Set(mine.map((s) => s.title)))
  lines.push('', `Vi har arbejdet med: ${titles.join(', ')}.`)
  const mastered = Object.keys(progress.skills)
    .filter((id) => mastery(progress.skills[id]).mastered)
    .map((id) => SKILLS_BY_ID[id]?.mentorTitle ?? id)
  if (mastered.length) lines.push('', `Det sidder nu sikkert: ${mastered.join(', ')}.`)
  const mis = topMisconceptions(progress.misconceptions, 2).filter((m) => m.last >= since)
  if (mis.length) {
    lines.push('', 'Det øver vi videre på:')
    for (const m of mis) {
      const info = MISCONCEPTIONS[m.id as keyof typeof MISCONCEPTIONS]
      if (info) lines.push(`• ${info.navn}. ${info.mentor}`)
    }
  }
  const focus = progress.focusSkill ? SKILLS_BY_ID[progress.focusSkill] : undefined
  if (focus) lines.push('', `Næste fokus: ${focus.mentorTitle}.`)
  lines.push('', 'Hilsen')
  return lines.join('\n')
}
