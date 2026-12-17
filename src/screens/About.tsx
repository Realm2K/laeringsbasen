import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Logo } from '../components/Logo'
import { useWorldTheme } from '../components/WorldTheme'

/** "Om siden" – til forældre og andre voksne. */
export function About() {
  useWorldTheme(null)
  return (
    <div className="page about">
      <header className="topbar">
        <Link to="/" className="btn btn-ghost" aria-label="Til forsiden">
          <Icon name="back" /> Forsiden
        </Link>
        <span className="spacer" />
        <Logo />
      </header>
      <main className="container prose">
        <h1>Om Læringsbasen</h1>
        <p className="lead">
          Læringsbasen er en lille øveside i matematik, lavet til to søskende og deres lektiehjælper. Den træner talforståelse for de mindste og decimaltal og brøker for de lidt større – med fokus på at forstå, ikke bare at huske.
        </p>
        <h2>To verdener</h2>
        <div className="about-grid">
          <section className="card">
            <h3>Hvem er størst?</h3>
            <p>Til 0.–2. klasse. Alt bliver læst højt, og der er store knapper og billeder i stedet for tekst. Barnet sammenligner mængder, tårne og tal – fra 0–5 op til tocifrede tal. Tiere er blå stænger, enere er orange terninger, og reglen “Tieren først!” går igen overalt.</p>
          </section>
          <section className="card">
            <h3>Brøk- og decimalbasen</h3>
            <p>Til 4.–5. klasse. Decimaltal på tallinjen med zoom, hundredekvadrat, positionstavle med veksling, penge og målebånd – og brøker med pizza, stang og brøkvæg. En “bro” viser, hvordan 1/2, 0,5 og 50 % hænger sammen.</p>
          </section>
        </div>
        <h2>Sådan lærer siden fra sig</h2>
        <ul>
          <li><strong>Konkret → billede → tal.</strong> Nye ting vises først med ting man kan røre ved, så med billeder og til sidst kun med tal. Knappen “Vis mig” henter billedet frem igen.</li>
          <li><strong>Fejl er information.</strong> Siden siger aldrig “Forkert”. Den viser i stedet, hvorfor svaret ikke passer – fx på en tallinje – og noterer, hvilken typisk misforståelse der kan ligge bag, så den voksne kan hjælpe målrettet.</li>
          <li><strong>Hjælp i tre trin.</strong> Et spørgsmål, så en tegning, så et gennemregnet eksempel med andre tal. Siden giver aldrig bare svaret.</li>
          <li><strong>Tilpasser sig.</strong> Går det let, bliver det sværere. Går det svært, bliver det lettere, og næste opgave starter med et eksempel. En færdighed tæller først som “sikker”, når 8 af de seneste 10 er løst uden hjælp, fordelt på mindst to dage.</li>
          <li><strong>Korte runder.</strong> 3–6 minutter, og hver runde slutter med stjerner og “Det lærte du i dag”. Der er ingen “game over”, og børnene sammenlignes aldrig med hinanden.</li>
        </ul>
        <h2>Data og privatliv</h2>
        <p>Alt gemmes kun i denne browser på denne enhed. Siden sender ingen data om børnene nogen steder hen, har ingen reklamer eller sporing og henter intet fra andre sider (undtagen Microsofts stemme, hvis mentoren slår den til – se nedenfor). Mentoren kan tage en sikkerhedskopi (en fil) og læse den ind igen på en anden enhed.</p>
        <p>Oplæsningen bruger enhedens indbyggede danske stemme. Findes der ingen dansk stemme, vises en lille besked til den voksne, og alt virker stadig – bare uden lyd.</p>
        <p>Mentoren kan i stedet slå Microsofts danske stemme til med sin egen Azure-nøgle. Så sendes kun den tekst, der skal læses op (fx “Hvilket tal er størst?”), til Microsoft for at blive lavet til lyd – aldrig børnenes navne, svar eller resultater. Lyden gemmes på enheden, så hver sætning kun hentes én gang.</p>
        <h2>Installér som app</h2>
        <p>På iPad: åbn siden i Safari, tryk på Del-knappen og vælg “Føj til hjemmeskærm”. På computer: brug installér-ikonet i adresselinjen. Siden virker også uden internet, når den først er åbnet én gang.</p>
        <p className="muted small">Figurer, ikoner og tegninger er lavet til siden. Skrifttyper: Nunito, Space Grotesk og Inter (SIL Open Font License).</p>
      </main>
    </div>
  )
}
