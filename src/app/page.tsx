"use client";

import { useEffect, useState } from "react";
import { gameConfig, type Locale } from "@/config/game";
import { translations } from "@/i18n/translations";
import { GameScreen } from "@/components/GameScreen";

type Screen = "lobby" | "versus" | "game" | "end";

export default function Home() {
  const [locale, setLocale] = useState<Locale>(gameConfig.defaultLocale);
  const [screen, setScreen] = useState<Screen>("lobby");
  const [names, setNames] = useState<[string, string]>(["", ""]);
  const [winner, setWinner] = useState("");
  const [muted, setMuted] = useState(false);
  const t = translations[locale];
  const dir = locale === "he" ? "rtl" : "ltr";
  const resolvedNames: [string, string] = [names[0].trim() || t.player1, names[1].trim() || t.player2];

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [dir, locale]);

  const begin = () => setScreen("game");
  const finish = (winnerName: string) => {
    setWinner(winnerName);
    setScreen("end");
  };
  const lobby = () => setScreen("lobby");

  if (screen === "game") {
    return (
      <div dir={dir} lang={locale}>
        <GameScreen
          locale={locale}
          names={resolvedNames}
          muted={muted}
          onToggleMute={() => setMuted((value) => !value)}
          onEnd={finish}
          onLobby={lobby}
        />
      </div>
    );
  }

  return (
    <main className="app-shell" dir={dir} lang={locale}>
      <button className="language-toggle" onClick={() => setLocale((value) => value === "he" ? "en" : "he")}>
        {locale === "he" ? "EN" : "עב"}
      </button>

      {screen === "lobby" && (
        <section className="lobby">
          <div className="brand-mark" aria-hidden="true">
            <i />
            <span>8</span>
          </div>
          <p className="eyebrow">{t.localEightBall}</p>
          <h1>{gameConfig.brand[locale]}</h1>
          <div className="gold-rule" />
          <button className="primary-btn local-play" onClick={() => setScreen("versus")}>
            <span className="button-ball">8</span>
            {t.localGame}
          </button>
          <div className="feature-grid">
            {(["online", "friend", "shop", "ranking", "friends"] as const).map((key) => (
              <button key={key} className="feature-card" disabled>
                <span>{t[key]}</span>
                <small>{t.soon}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      {screen === "versus" && (
        <section className="versus-screen">
          <button className="text-btn back-btn" onClick={lobby}>← {t.back}</button>
          <p className="eyebrow">{t.players}</p>
          <h1>{gameConfig.brand[locale]}</h1>
          <div className="versus-card">
            <label>
              <span className="player-orb">1</span>
              <input
                value={names[0]}
                maxLength={18}
                placeholder={t.player1}
                onChange={(event) => setNames([event.target.value, names[1]])}
              />
            </label>
            <strong>{t.versus}</strong>
            <label>
              <span className="player-orb alt">2</span>
              <input
                value={names[1]}
                maxLength={18}
                placeholder={t.player2}
                onChange={(event) => setNames([names[0], event.target.value])}
              />
            </label>
          </div>
          <button className="primary-btn" onClick={begin}>{t.start}</button>
        </section>
      )}

      {screen === "end" && (
        <section className="end-screen">
          <div className="winner-rays" aria-hidden="true" />
          <span className="winner-ball">8</span>
          <p className="eyebrow">{gameConfig.brand[locale]}</p>
          <h1>{winner} {t.wins}</h1>
          <button className="primary-btn" onClick={begin}>{t.replay}</button>
          <button className="secondary-btn" onClick={lobby}>{t.lobby}</button>
        </section>
      )}
    </main>
  );
}
