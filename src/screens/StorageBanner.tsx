import { storageStatus, useData } from '../storage/store'
import { Icon } from '../components/Icon'

/** Vises hvis lagring ikke virker (fx privat browsing) eller data ikke kunne læses. */
export function StorageBanner() {
  useData((d) => d)
  const s = storageStatus()
  if (s.ok && !s.loadError) return null
  return (
    <div className="banner storage-banner" role="alert">
      <Icon name="info" />
      <span>
        {s.loadError
          ? `De gemte data kunne ikke læses (${s.loadError}). En sikkerhedskopi er gemt på enheden, og siden er startet forfra.`
          : 'Siden kan ikke gemme på denne enhed (måske privat browsing). Fremskridt går tabt, når fanen lukkes.'}
      </span>
    </div>
  )
}
