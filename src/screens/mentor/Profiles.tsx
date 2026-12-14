import { useState } from 'react'
import { Avatar } from '../../components/art'
import { Icon } from '../../components/Icon'
import { ProfileForm, WORLD_NAMES } from '../../components/ProfileForm'
import { createProfile, deleteProfile, editProfile } from '../../storage/actions'
import { useData } from '../../storage/store'

export function Profiles() {
  const profiles = useData((d) => d.profiles)
  const [mode, setMode] = useState<{ kind: 'new' } | { kind: 'edit'; id: string } | null>(null)
  const [confirmDel, setConfirmDel] = useState<string | null>(null)
  return (
    <>
      <div className="row-between">
        <h1>Profiler</h1>
        {!mode && (
          <button type="button" className="btn btn-primary" onClick={() => setMode({ kind: 'new' })}>
            <Icon name="plus" /> Ny profil
          </button>
        )}
      </div>
      {mode?.kind === 'new' && (
        <div className="card">
          <h2>Ny profil</h2>
          <ProfileForm
            submitLabel="Opret profil"
            onCancel={() => setMode(null)}
            onSubmit={(v) => {
              createProfile(v.name, v.avatar, v.world)
              setMode(null)
            }}
          />
        </div>
      )}
      {profiles.length === 0 && !mode && <p className="muted">Ingen profiler endnu.</p>}
      <ul className="profile-list" role="list">
        {profiles.map((p) => (
          <li key={p.id} className="card profile-row">
            {mode?.kind === 'edit' && mode.id === p.id ? (
              <ProfileForm
                initial={{ name: p.name, avatar: p.avatar, world: p.world }}
                submitLabel="Gem"
                onCancel={() => setMode(null)}
                onSubmit={(v) => {
                  editProfile(p.id, v)
                  setMode(null)
                }}
              />
            ) : (
              <>
                <Avatar id={p.avatar} size={56} />
                <div className="pr-main">
                  <strong>{p.name}</strong>
                  <span className="muted small">{WORLD_NAMES[p.world].title}</span>
                </div>
                {confirmDel === p.id ? (
                  <div className="btn-row confirm" role="group" aria-label="Bekræft sletning">
                    <span className="small">Slet {p.name} og alle fremskridt?</span>
                    <button type="button" className="btn btn-danger" onClick={() => { deleteProfile(p.id); setConfirmDel(null) }}>
                      <Icon name="trash" /> Ja, slet
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => setConfirmDel(null)}>
                      Fortryd
                    </button>
                  </div>
                ) : (
                  <div className="btn-row">
                    <button type="button" className="btn btn-soft" onClick={() => setMode({ kind: 'edit', id: p.id })}>
                      <Icon name="edit" /> Ret
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => setConfirmDel(p.id)} aria-label={`Slet ${p.name}`}>
                      <Icon name="trash" /> Slet
                    </button>
                  </div>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
