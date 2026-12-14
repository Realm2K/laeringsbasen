import { Component, type ReactNode } from 'react'

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="container error-page" role="alert">
        <h1>Ups – noget gik galt</h1>
        <p>Siden stødte på en fejl. Dine data er gemt på enheden og er ikke tabt.</p>
        <div className="btn-row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              this.setState({ error: null })
              window.location.hash = '#/'
            }}
          >
            Til forsiden
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => window.location.reload()}>
            Genindlæs
          </button>
        </div>
        <details>
          <summary>Teknisk besked (til mentoren)</summary>
          <pre>{this.state.error.message}</pre>
        </details>
      </div>
    )
  }
}
