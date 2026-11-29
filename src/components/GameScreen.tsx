"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { gameConfig, type Locale } from "@/config/game";
import type { CueStats } from "@/config/catalog";
import { translations } from "@/i18n/translations";
import { PoolCanvas, type PoolCanvasHandle } from "./PoolCanvas";
import { concede, evaluateShot, initialMatchState, mustCallPocket, type Foul, type MatchState, type ShotReport } from "@/game/rules";
import { createRack, type Ball } from "@/game/physics";

type TableTheme = { feltColor: number; railAccent: number };

type Props = {
  locale: Locale;
  names: [string, string];
  muted: boolean;
  cueStats?: CueStats;
  tableTheme?: TableTheme;
  onToggleMute: () => void;
  onEnd: (winner: string) => void;
  onLobby: () => void;
};

export function GameScreen({ locale, names, muted, cueStats, tableTheme, onToggleMute, onEnd, onLobby }: Props) {
  const t = translations[locale];
  const tableRef = useRef<PoolCanvasHandle>(null);
  const beforeRef = useRef<Ball[]>([]);
  const [match, setMatch] = useState<MatchState>(initialMatchState);
  const [locked, setLocked] = useState(true);
  const [aimed, setAimed] = useState(false);
  const [power, setPower] = useState(55);
  const [seconds, setSeconds] = useState<number>(gameConfig.turnSeconds);
  const [handoff, setHandoff] = useState(false);
  const [foul, setFoul] = useState<Foul | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const [cuePlaced, setCuePlaced] = useState(false);
  const [balls, setBalls] = useState<Ball[]>(createRack);

  const finishIfWon = useCallback((next: MatchState) => {
    if (next.winner !== null) onEnd(names[next.winner]);
  }, [names, onEnd]);

  const completeTurn = useCallback((report: ShotReport, after: Ball[]) => {
    const result = evaluateShot(beforeRef.current, match, report);
    setBalls(after);
    setMatch(result.state);
    setFoul(result.foul);
    setPower(55);
    finishIfWon(result.state);
    if (result.state.winner !== null) return;
    setSeconds(gameConfig.turnSeconds);
    if (result.state.currentPlayer !== match.currentPlayer) {
      setHandoff(true);
      setLocked(true);
    } else {
      setLocked(false);
    }
    if (result.state.ballInHand) {
      window.setTimeout(() => tableRef.current?.enableBallInHand(false), 0);
    }
  }, [finishIfWon, match]);

  useEffect(() => {
    if (locked || handoff || !cuePlaced || match.winner !== null) return;
    const id = window.setInterval(() => {
      setSeconds((value) => {
        if (value > 1) return value - 1;
        const balls = tableRef.current?.getBalls() ?? [];
        beforeRef.current = balls;
        completeTurn({
          firstContact: null,
          potted: [],
          pocketByBall: {},
          railAfterContact: false,
          scratch: false,
          timeout: true,
        }, balls);
        return gameConfig.turnSeconds;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [completeTurn, cuePlaced, handoff, locked, match.winner]);

  useEffect(() => {
    if (!foul) return;
    const id = window.setTimeout(() => setFoul(null), 1600);
    return () => window.clearTimeout(id);
  }, [foul]);

  const fire = () => {
    if (power <= 0 || !aimed || locked || (mustCallPocket(balls, match) && match.calledPocket === null)) return;
    setLocked(true);
    tableRef.current?.shoot(power / 100);
  };

  const readyAfterPass = () => {
    setHandoff(false);
    setLocked(false);
    setFoul(null);
  };

  const choosePocket = (pocket: number) => {
    setMatch((current) => ({ ...current, calledPocket: pocket }));
  };

  const doForfeit = () => {
    const next = concede(match);
    setMatch(next);
    setExitOpen(false);
    finishIfWon(next);
  };

  const callRequired = mustCallPocket(balls, match);
  const remaining = {
    solid: balls.filter((ball) => ball.kind === "solid" && !ball.potted).length,
    stripe: balls.filter((ball) => ball.kind === "stripe" && !ball.potted).length,
  };
  const playerGroupLabel = (player: 0 | 1) => {
    const assigned = match.groups[player];
    return assigned ? t[assigned === "solid" ? "solids" : "stripes"] : t.openTable;
  };

  return (
    <main className="game-shell">
      <header className="game-topbar">
        <button className="icon-btn" onClick={() => setExitOpen(true)} aria-label={t.exit}>×</button>
        <div className={`player-card ${match.currentPlayer === 0 ? "active" : ""}`}>
          <strong dir="auto">{names[0]}</strong>
          <span>{playerGroupLabel(0)}</span>
        </div>
        <div className="match-center">
          <div className={`timer ${seconds <= 10 ? "timer-danger" : ""}`}>{seconds}</div>
          <span>{t.remaining}: ● {remaining.solid} · ◐ {remaining.stripe}</span>
        </div>
        <div className={`player-card ${match.currentPlayer === 1 ? "active" : ""}`}>
          <strong dir="auto">{names[1]}</strong>
          <span>{playerGroupLabel(1)}</span>
        </div>
        <button className="icon-btn" onClick={onToggleMute} aria-label={muted ? t.muted : t.sound}>{muted ? "♩" : "♪"}</button>
      </header>

      {foul && <div className="foul-banner"><strong>{t.foul}</strong> · {t[foul]}</div>}

      <section className="table-stage">
        <div className="table-column">
          <PoolCanvas
            ref={tableRef}
            tableLabel={t.poolTable}
            power={power / 100}
            cueStats={cueStats}
            tableTheme={tableTheme}
            selectedPocket={match.calledPocket}
            locked={locked}
            onAim={setAimed}
            onShotStart={(balls) => { beforeRef.current = balls; setLocked(true); }}
            onShotEnd={completeTurn}
            onCuePlaced={() => {
              setCuePlaced(true);
              setLocked(false);
              setMatch((current) => ({ ...current, ballInHand: false }));
            }}
          />
          <p className="cue-hint">{match.ballInHand || !cuePlaced ? t.placeCue : t.cueHint}</p>
        </div>
        <div className="power-control">
          <span>{t.power}</span>
          <input
            aria-label={t.power}
            type="range"
            min="0"
            max="100"
            value={power}
            disabled={locked || !aimed}
            onChange={(event) => setPower(Number(event.target.value))}
            onPointerUp={fire}
            onTouchEnd={fire}
          />
          <b>{power}%</b>
          <small>{t.release}</small>
        </div>
      </section>

      {callRequired && (
        <aside className="pocket-picker">
          <strong>{t.callPocket}</strong>
          <div>
            {[0, 1, 2, 3, 4, 5].map((pocket) => (
              <button
                key={pocket}
                className={match.calledPocket === pocket ? "selected" : ""}
                onClick={() => choosePocket(pocket)}
              >
                {pocket + 1}
              </button>
            ))}
          </div>
        </aside>
      )}

      {handoff && (
        <div className="overlay">
          <div className="modal handoff-card">
            <span className="gold-orb">8</span>
            <h2>{t.passPhone}</h2>
            <p>{names[match.currentPlayer]}</p>
            <button className="primary-btn" onClick={readyAfterPass}>{t.tapReady}</button>
          </div>
        </div>
      )}

      {exitOpen && (
        <div className="overlay">
          <div className="modal">
            <h2>{t.exitTitle}</h2>
            <p>{t.exitBody}</p>
            <div className="modal-actions">
              <button className="secondary-btn" onClick={() => setExitOpen(false)}>{t.cancel}</button>
              <button className="danger-btn" onClick={doForfeit}>{t.forfeit}</button>
            </div>
            <button className="text-btn" onClick={onLobby}>{t.lobby}</button>
          </div>
        </div>
      )}
    </main>
  );
}
