import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { PinPad } from '../components/PinPad'
import { ProfileForm } from '../components/ProfileForm'
import { useWorldTheme } from '../components/WorldTheme'
import { createProfile, setPin } from '../storage/actions'
import { useData } from '../storage/store'
import { Logo } from '../components/Logo'

/** Første opstart: vælg mentor-PIN og opret første profil. */
export function Setup() {
  useWorldTheme(null)
  const data = useData((d) => d)
  const nav = useNavigate()
  const [step, setStep] = useState<'pin' | 'confirm' | 'profile'>(data.pinHash ? 'profile' : 'pin')
  const [first, setFirst] = useState('')
  const [err, setErr] = useState<string | null>(null)
  if (data.pinHash && data.profiles.length > 0 && step !== 'profile') return <Navigate to="/" replace />
  return (
    <div className="page setup">
      <header className="topbar">
        <Logo />
      </header>
      <main className="container setup-main">
        <div className="card setup-card">
          {step !== 'profile' && (
            <>
              <p className="setup-intro">
                Velkommen! Først vælger du en 4-cifret <strong>mentor-PIN</strong>. Den holder børnene ude af mentor-tilstanden (det er ikke rigtig sikkerhed).
              </p>
              {step === 'pin' ? (
                <PinPad
                  title="Vælg en PIN"
                  error={err}
                  onComplete={(p) => {
                    setFirst(p)
                    setErr(null)
                    setStep('confirm')
                  }}
                />
              ) : (
                <PinPad
                  title="Gentag din PIN"
                  error={err}
                  onComplete={(p) => {
                    if (p !== first) {
                      setErr('De to PIN-koder var ikke ens. Prøv igen.')
                      setStep('pin')
                      return
                    }
                    setPin(p)
                    setStep('profile')
                  }}
                />
              )}
            </>
          )}
          {step === 'profile' && (
            <>
              <h2>Opret den første profil</h2>
              <p className="muted">Du kan oprette flere profiler senere under Mentor → Profiler.</p>
              <ProfileForm
                submitLabel="Opret profil"
                onSubmit={(v) => {
                  createProfile(v.name, v.avatar, v.world)
                  nav('/', { replace: true })
                }}
              />
            </>
          )}
        </div>
      </main>
    </div>
  )
}
