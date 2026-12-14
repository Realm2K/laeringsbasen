import { isUnlocked } from '../engine/progression'
import { SKILLS_BY_ID } from '../skills'
import type { ProfileProgress } from '../storage/schema'
import { Icon } from '../components/Icon'

export function unlocked(progress: ProfileProgress, skillId: string): boolean {
  const s = SKILLS_BY_ID[skillId]
  return !!s && isUnlocked(s, { skills: progress.skills, unlocked: progress.unlocked, skipped: progress.skipped }) && (progress.skills[skillId]?.attempts.length ?? 0) > 0
}

/** Vælg modstander: computer eller mentor på samme skærm */
export function OpponentPick({ onPick, leo, cpuName }: { onPick: (o: 'cpu' | 'mentor') => void; leo: boolean; cpuName: string }) {
  return (
    <div className="opponent-pick anim-up">
      <h2>{leo ? 'Hvem spiller du mod?' : 'Vælg modstander'}</h2>
      <div className="btn-row">
        <button type="button" className="btn btn-primary btn-lg" onClick={() => onPick('cpu')}>
          <Icon name="play" /> {cpuName}
        </button>
        <button type="button" className="btn btn-soft btn-lg" onClick={() => onPick('mentor')}>
          <Icon name="users" /> {leo ? 'Min voksne' : 'Min mentor'}
        </button>
      </div>
    </div>
  )
}

export function Score({ items }: { items: { label: string; value: number | string }[] }) {
  return (
    <div className="game-score" aria-live="polite">
      {items.map((i) => (
        <span key={i.label} className="score-item">
          <span className="muted">{i.label}</span> <strong className="tabular">{i.value}</strong>
        </span>
      ))}
    </div>
  )
}
