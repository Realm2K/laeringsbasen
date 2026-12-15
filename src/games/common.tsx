import { isUnlocked } from '../engine/progression'
import { SKILLS_BY_ID } from '../skills'
import type { ProfileProgress } from '../storage/schema'
import { Icon } from '../components/Icon'
import type { ReactNode } from 'react'
import { Frog } from '../components/art'
import { SpeakButton } from '../components/SpeakButton'

export function unlocked(progress: ProfileProgress, skillId: string): boolean {
  const s = SKILLS_BY_ID[skillId]
  return !!s && isUnlocked(s, { skills: progress.skills, unlocked: progress.unlocked, skipped: progress.skipped }) && (progress.skills[skillId]?.attempts.length ?? 0) > 0
}

/** Vælg modstander: computer eller mentor på samme skærm */
export function OpponentPick({ onPick, leo, cpuName }: { onPick: (o: 'cpu' | 'mentor') => void; leo: boolean; cpuName: string }) {
  return (
    <div className="opponent-pick anim-up">
      <h2>{leo ? 'Hvem spiller du mod?' : 'Vælg modstander'}</h2>
      <div className="opp-cards">
        <button type="button" className="btn btn-primary opp-card" onClick={() => onPick('cpu')}>
          <span className="opp-art" aria-hidden="true">
            {leo ? <Frog size={84} /> : <Icon name="robot" size={52} />}
          </span>
          <span className="opp-name">{cpuName}</span>
        </button>
        <button type="button" className="btn btn-soft opp-card" onClick={() => onPick('mentor')}>
          <span className="opp-art" aria-hidden="true">
            <Icon name="users" size={52} />
          </span>
          <span className="opp-name">{leo ? 'Min voksne' : 'Min mentor'}</span>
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

/** Frøen Hop siger noget i en taleboble (samme udtryk som i opgaverne). */
export function GameSay({ children, say, mood = 'glad' }: { children: ReactNode; say: string; mood?: 'glad' | 'taenker' | 'jubel' }) {
  return (
    <div className="task-head game-say" aria-live="polite">
      <Frog size={64} mood={mood} className="task-frog" />
      <div className="bubble">
        <p className="prompt">{children}</p>
        <SpeakButton text={say} big />
      </div>
    </div>
  )
}
