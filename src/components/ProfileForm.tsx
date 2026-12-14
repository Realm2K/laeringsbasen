import { useState } from 'react'
import type { WorldId } from '../generators/types'
import type { AvatarId } from '../storage/schema'
import { AVATARS, Avatar } from './art'

export const WORLD_NAMES: Record<WorldId, { title: string; sub: string }> = {
  'smaa-tal': { title: 'Hvem er størst?', sub: 'Tal og mængder (ca. 0.–2. klasse)' },
  'brok-decimal': { title: 'Brøk- og decimalbasen', sub: 'Decimaltal og brøker (ca. 4.–5. klasse)' },
}

export function ProfileForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: { name: string; avatar: AvatarId; world: WorldId }
  submitLabel: string
  onSubmit: (v: { name: string; avatar: AvatarId; world: WorldId }) => void
  onCancel?: () => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [avatar, setAvatar] = useState<AvatarId>(initial?.avatar ?? 'raev')
  const [world, setWorld] = useState<WorldId>(initial?.world ?? 'smaa-tal')
  const valid = name.trim().length > 0 && name.trim().length <= 24
  return (
    <form
      className="profile-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) onSubmit({ name: name.trim(), avatar, world })
      }}
    >
      <div className="field">
        <label htmlFor="pf-name">Fornavn</label>
        <input id="pf-name" className="input" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} autoComplete="off" placeholder="Barnets fornavn" />
      </div>
      <fieldset className="field">
        <legend>Avatar</legend>
        <div className="avatar-pick">
          {AVATARS.map((a) => (
            <label key={a.id} className={`avatar-opt${avatar === a.id ? ' on' : ''}`}>
              <input type="radio" name="avatar" value={a.id} checked={avatar === a.id} onChange={() => setAvatar(a.id)} className="sr-only" />
              <Avatar id={a.id} size={56} />
              <span>{a.navn}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field">
        <legend>Verden</legend>
        <div className="world-pick">
          {(Object.keys(WORLD_NAMES) as WorldId[]).map((w) => (
            <label key={w} className={`world-opt w-${w}${world === w ? ' on' : ''}`}>
              <input type="radio" name="world" value={w} checked={world === w} onChange={() => setWorld(w)} className="sr-only" />
              <strong>{WORLD_NAMES[w].title}</strong>
              <span>{WORLD_NAMES[w].sub}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="btn-row">
        <button type="submit" className="btn btn-primary" disabled={!valid}>
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Annullér
          </button>
        )}
      </div>
    </form>
  )
}
