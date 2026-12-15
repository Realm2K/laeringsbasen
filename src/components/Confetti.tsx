/** Lille konfetti-regn til slutskærme. Ren CSS; skjules ved "reducér bevægelse". */
const COLORS = ['#f5b400', '#2a8c4a', '#d9468a', '#1f5fd1', '#e8740c', '#35d0bf']

export function Confetti({ pieces = 36 }: { pieces?: number }) {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: pieces }, (_, i) => {
        const left = (i * 37) % 100
        const delay = ((i * 53) % 900) / 1000
        const dur = 2.2 + ((i * 29) % 12) / 10
        const rot = (i * 47) % 360
        return (
          <span
            key={i}
            style={{
              left: `${left}%`,
              background: COLORS[i % COLORS.length],
              animationDelay: `${delay}s`,
              animationDuration: `${dur}s`,
              transform: `rotate(${rot}deg)`,
              width: i % 3 === 0 ? 8 : 12,
              height: i % 3 === 0 ? 14 : 8,
              borderRadius: i % 4 === 0 ? '50%' : 2,
            }}
          />
        )
      })}
    </div>
  )
}
