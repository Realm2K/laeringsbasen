/** Kort mentor-guide inde i appen. */
export function Guide() {
  return (
    <div className="prose">
      <h1>Mentor-guide</h1>
      <p className="lead">Fem minutter, der gør siden mere værd.</p>
      <h2>Før I starter</h2>
      <ol>
        <li>Opret en profil for hvert barn under <strong>Profiler</strong>. Vælg “Hvem er størst?” til de mindste og “Brøk- og decimalbasen” til de større.</li>
        <li>Tjek lyden: Den lille skal kunne høre oplæsningen. På iPad skal lydknappen være slået til, og den første lyd starter først efter et tryk.</li>
        <li>Lyder stemmen dårligt? Under Data og indstillinger → Lyd og oplæsning kan du vælge Microsofts naturlige danske stemme. Den kræver en gratis nøgle fra Microsoft Azure – vejledningen står samme sted.</li>
        <li>Lad barnet selv trykke på sit eget billede på forsiden.</li>
      </ol>
      <h2>Under en runde</h2>
      <ul>
        <li>En runde tager 3–6 minutter. Én til to runder om dagen er rigeligt – flere korte dage slår én lang.</li>
        <li>Når barnet svarer forkert, viser siden et billede eller en tallinje, der forklarer. Lad barnet kigge og sige med egne ord, hvad det ser.</li>
        <li>Pæren giver hjælp i tre trin. Det er helt okay at bruge den – men opgaven tæller så ikke med i “sikker”.</li>
        <li>“Vis mig” henter den konkrete tegning frem igen, når opgaven kun står med tal.</li>
      </ul>
      <h2>Overblikket</h2>
      <ul>
        <li><strong>Sikker</strong> betyder 8 af de seneste 10 opgaver løst uden hjælp, fordelt på mindst to dage. <strong>På vej</strong> betyder, at den næste bane er låst op.</li>
        <li><strong>Typiske fejl</strong> viser, hvilke misforståelser barnet oftest viser. Under hver står et konkret råd. Brug “Forklar”-tavlen til at vise det med de samme figurer som i opgaverne.</li>
        <li><strong>Dagens fokus</strong> sætter et flag ved en bane, så barnet ved, hvor det skal starte.</li>
      </ul>
      <h2>Forklar-tavlen</h2>
      <p>Alle figurer fra siden kan åbnes i fuld skærm – tierrammer, tiere og enere, vippe, zoom-tallinje, hundredekvadrat, positionstavle, penge, brøkvæg og flere. Brug dem, når I sidder sammen, og lad barnet selv trykke og trække.</p>
      <h2>Print</h2>
      <p>Under <strong>Print</strong> kan du lave et A4-ark med opgaver fra de samme opgavetyper som på skærmen. Facit kommer på en separat side. Tryk “Nyt ark” for nye tal.</p>
      <h2>Spil</h2>
      <p>Spillene åbner, når barnet er i gang med de baner, de bygger på. Leonora finder sine spil i teltet på kortet (“Legepladsen”) – Ballonerne er åben fra start, de andre åbner bane for bane. I flere af spillene kan en voksen være modspiller på samme skærm – fx “Gæt mit tal”, hvor den voksne vælger det hemmelige tal.</p>
      <h2>Data</h2>
      <p>Alt ligger kun på denne enhed. Tag en sikkerhedskopi under <strong>Data og indstillinger</strong> en gang imellem, og læs den ind på en ny enhed, hvis I skifter.</p>
    </div>
  )
}
