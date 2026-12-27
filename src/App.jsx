import { useCallback, useEffect, useMemo, useState } from "react";
import { ComposableMap, Geographies, Geography, Marker, ZoomableGroup } from "react-simple-maps";
import { createClient } from "@supabase/supabase-js";
import { COUNTRIES, COUNTRY_COUNT } from "./countries.js";

const GEO_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json";
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const shuffle = list => {
  const shuffled = [...list];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};
const formatTime = seconds => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

export default function App() {
  const [screen, setScreen] = useState("home");
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(0);
  const [marks, setMarks] = useState({});
  const [mapIdSignature, setMapIdSignature] = useState("");
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [startedAt, setStartedAt] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [name, setName] = useState("");
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardError, setLeaderboardError] = useState("");
  const [saving, setSaving] = useState(false);
  const [scoreSaved, setScoreSaved] = useState(false);

  const current = queue[index];
  const correct = correctCount;
  const finished = screen === "result";

  useEffect(() => {
    if (screen !== "playing" || !startedAt) return;
    const tick = () => setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [screen, startedAt]);

  const loadLeaderboard = useCallback(async () => {
    if (!supabase) {
      setLeaderboardError("Topplistan aktiveras när Supabase är konfigurerat.");
      return;
    }
    const { data, error } = await supabase.from("scores")
      .select("id, player_name, score, duration_seconds, created_at")
      .order("score", { ascending: false })
      .order("duration_seconds", { ascending: true })
      .order("created_at", { ascending: true })
      .limit(10);
    if (error) setLeaderboardError("Kunde inte hämta topplistan just nu.");
    else { setLeaderboard(data || []); setLeaderboardError(""); }
  }, []);

  useEffect(() => { loadLeaderboard(); }, [loadLeaderboard]);

  const startGame = () => {
    setQueue(shuffle(COUNTRIES));
    setIndex(0);
    setMarks({});
    setCorrectCount(0);
    setScoreSaved(false);
    setFeedback("");
    setElapsed(0);
    setStartedAt(Date.now());
    setScreen("playing");
  };

  const answer = (featureId) => {
    if (!current || feedback) return;
    const picked = COUNTRIES.find(c => c.id === String(featureId).padStart(3, "0"));
    if (!picked) return;
    const isCorrect = picked.code === current.code;
    setMarks(prev => ({ ...prev, [featureId]: isCorrect ? "correct" : "wrong" }));
    if (isCorrect) setCorrectCount(value => value + 1);
    setFeedback(isCorrect ? `Rätt! ${current.name}.` : `Inte riktigt – du klickade på ${picked.name}. Rätt land var ${current.name}.`);
    window.setTimeout(() => {
      if (index + 1 >= queue.length) {
        setElapsed(Math.floor((Date.now() - startedAt) / 1000));
        setScreen("result");
      } else {
        setIndex(i => i + 1);
        setFeedback("");
      }
    }, 850);
  };

  const saveScore = async (event) => {
    event.preventDefault();
    if (!supabase || !name.trim()) return;
    setSaving(true);
    const { error } = await supabase.from("scores").insert({
      player_name: name.trim().slice(0, 24),
      score: correct,
      duration_seconds: elapsed
    });
    setSaving(false);
    if (error) {
      setLeaderboardError("Resultatet kunde inte sparas. Försök igen.");
      return;
    }
    await loadLeaderboard();
    setScoreSaved(true);
    setName("");
  };

  const mapLegend = useMemo(() => (
    <div className="legend">
      <span><i className="dot green" /> Rätt</span>
      <span><i className="dot red" /> Fel</span>
      <span><i className="dot neutral" /> Ej besvarat</span>
    </div>
  ), []);

  return <main className="app-shell">
    <header className="topbar">
      <a className="brand" href="#" onClick={e => { e.preventDefault(); setScreen("home"); }}>
        <span className="brand-mark">◎</span> WORLD<span>GAME</span>
      </a>
      <button className="text-button" onClick={loadLeaderboard}>Topplista ↗</button>
    </header>

    {screen === "home" && <section className="hero">
      <div className="eyebrow">GEOGRAFI · 202 LÄNDER · ETT FÖRSÖK</div>
      <h1>Hela världen.<br/><em>På dina fingertoppar.</em></h1>
      <p className="intro">Hur bra koll har du egentligen på världskartan? Placera ut alla 202 länder. Varje klick räknas – och resultatet hamnar på topplistan.</p>
      <div className="home-stats">
        <div><strong>202</strong><span>länder</span></div>
        <div><strong>1</strong><span>försök per land</span></div>
        <div><strong>∞</strong><span>nya utmaningar</span></div>
      </div>
      <button className="primary-button" onClick={startGame}>Starta spelet <span>→</span></button>
      <p className="small-note">Ingen tidsgräns. Men snabbast vinner vid lika poäng.</p>
      <Leaderboard rows={leaderboard} error={leaderboardError} />
    </section>}

    {screen === "playing" && <section className="game">
      <div className="game-heading">
        <div><div className="eyebrow">PLACERA UT LANDET</div><h2>{current?.name || "Klart!"}</h2></div>
        <div className="timer">{formatTime(elapsed)}</div>
      </div>
      <div className="progress-row"><span>{index + 1} <small>/ {queue.length}</small></span><span>{correct} rätt</span></div>
      <div className="progress-track"><div style={{ width: `${(index / queue.length) * 100}%` }} /></div>
      {feedback && <div className={feedback.startsWith("Rätt") ? "feedback good" : "feedback bad"}>{feedback}</div>}
      <div className="map-wrap" style={{ pointerEvents: feedback ? "none" : "auto" }}>
        <ComposableMap projectionConfig={{ scale: 155 }} width={1000} height={520} className="world-map">
          <ZoomableGroup center={[0, 8]} minZoom={1} maxZoom={5}>
            <Geographies geography={GEO_URL}>
              {({ geographies }) => <CountryShapes geographies={geographies} marks={marks} answer={answer} onIdsChange={setMapIdSignature} />}
            </Geographies>
            {mapIdSignature && COUNTRIES.filter(country =>
              !mapIdSignature.split(",").includes(country.id) && country.coordinates?.length === 2
            ).map(country => {
              const state = marks[country.id];
              return <Marker key={country.code} coordinates={[country.coordinates[1], country.coordinates[0]]}>
                <circle
                  r={state === "correct" || state === "wrong" ? 4 : 3}
                  fill={state === "correct" ? "#35c78a" : state === "wrong" ? "#ed6a70" : "#e4c47a"}
                  stroke="#101a2b"
                  strokeWidth={1}
                  style={{ cursor: "pointer" }}
                  onClick={() => answer(country.id)}
                />
              </Marker>;
            })}
          </ZoomableGroup>
        </ComposableMap>
      </div>
      {mapLegend}
      <p className="map-hint">Klicka på landet du tror är <strong>{current?.name}</strong>. Du kan zooma in på kartan.</p>
      <div className="game-footer"><span>{index} av {queue.length} besvarade</span><button className="text-button" onClick={() => { if (confirm("Avsluta spelet? Ditt resultat sparas inte.")) setScreen("home"); }}>Avsluta</button></div>
    </section>}

    {finished && <section className="results">
      <div className="eyebrow">SPELET ÄR KLART</div>
      <h1>Världen är <em>kartlagd.</em></h1>
      <div className="score-panel">
        <div className="score-number">{correct}<small> / {queue.length}</small></div>
        <div><strong>{Math.round(correct / queue.length * 100)}% rätt</strong><span>Din geografikunskap i siffror</span></div>
      </div>
      <div className="result-grid">
        <div><span>Rätt svar</span><strong>{correct}</strong></div>
        <div><span>Fel svar</span><strong>{queue.length - correct}</strong></div>
        <div><span>Tid</span><strong>{formatTime(elapsed)}</strong></div>
      </div>
      <div className="result-actions">
        <button className="primary-button" onClick={startGame}>Spela igen <span>→</span></button>
        <button className="secondary-button" onClick={() => setScreen("home")}>Till startsidan</button>
      </div>
      <section className="submit-score">
        <h3>Ta en plats på topplistan</h3>
        <p>Skriv ditt namn och spara ditt resultat.</p>
        {supabase && !scoreSaved ? <form onSubmit={saveScore} className="name-form">
          <input value={name} onChange={e => setName(e.target.value)} maxLength={24} placeholder="Ditt namn" required />
          <button className="primary-button" disabled={saving}>{saving ? "Sparar…" : "Spara resultat"}</button>
        </form> : scoreSaved ? <p className="saved-note">Resultatet är sparat på topplistan.</p> : <p className="setup-note">Topplistan kräver att Supabase kopplas in. Se README för installation.</p>}
        {leaderboardError && <p className="error-note">{leaderboardError}</p>}
      </section>
      <Leaderboard rows={leaderboard} error={leaderboardError} />
    </section>}
    <footer className="footer">WORLDGAME <span>·</span> TESTA DIN VÄRLDSKOLL</footer>
  </main>;
}

function Leaderboard({ rows, error }) {
  return <section className="leaderboard">
    <div className="leader-heading"><div><div className="eyebrow">ALL TIME</div><h3>Topplistan</h3></div><span className="top-ten">TOP 10</span></div>
    {rows.length ? <ol>{rows.map((r, i) => <li key={r.id}>
      <span className="rank">{String(i + 1).padStart(2, "0")}</span>
      <strong>{r.player_name}</strong><span className="rank-score">{r.score}/202</span>
      <time>{formatTime(r.duration_seconds)}</time>
    </li>)}</ol> : <div className="empty-board">{error || "Ingen har tagit plats på listan ännu. Bli den första!"}</div>}
    <p className="board-caption">Sorteras efter flest rätt, därefter snabbast tid.</p>
  </section>;
}

function CountryShapes({ geographies, marks, answer, onIdsChange }) {
  const ids = useMemo(
    () => geographies.map(geo => String(geo.id).padStart(3, "0")),
    [geographies]
  );
  useEffect(() => { onIdsChange(ids.join(",")); }, [ids, onIdsChange]);

  return geographies.map(geo => {
    const id = String(geo.id).padStart(3, "0");
    const state = marks[id];
    return <Geography key={geo.rsmKey} geography={geo}
      onClick={() => answer(id)}
      style={{
        default: { fill: state === "correct" ? "#35c78a" : state === "wrong" ? "#ed6a70" : "#263951", stroke: "#101a2b", strokeWidth: 0.65, outline: "none", cursor: "pointer" },
        hover: { fill: state ? (state === "correct" ? "#35c78a" : "#ed6a70") : "#5c83ad", stroke: "#d8e6f4", strokeWidth: 1, outline: "none", cursor: "pointer" },
        pressed: { fill: "#7da5cf", outline: "none" }
      }} />;
  });
}
