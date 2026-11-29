"use client";

import { useEffect, useState } from "react";
import { gameConfig, type Locale } from "@/config/game";
import { cueStatsFromSlug, getCueBySlug, getTableSkinBySlug } from "@/config/catalog";
import { translations } from "@/i18n/translations";
import { GameScreen } from "@/components/GameScreen";
import { LoginGate } from "@/components/LoginGate";
import { ShopScreen } from "@/components/ShopScreen";
import { useAuth } from "@/contexts/AuthContext";

type Screen = "lobby" | "versus" | "game" | "end" | "shop" | "login-online" | "login-ranking" | "login-profile" | "login-shop";

export default function Home() {
  const [locale, setLocale] = useState<Locale>(gameConfig.defaultLocale);
  const [screen, setScreen] = useState<Screen>("lobby");
  const [names, setNames] = useState<[string, string]>(["", ""]);
  const [winner, setWinner] = useState("");
  const [muted, setMuted] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [dailyMsg, setDailyMsg] = useState<string | null>(null);
  const { ready, user, player, signInWithGoogle, signOut, claimDailyBonus, configured } = useAuth();
  const t = translations[locale];
  const dir = locale === "he" ? "rtl" : "ltr";
  const resolvedNames: [string, string] = [names[0].trim() || t.player1, names[1].trim() || t.player2];

  const equippedCue = player ? getCueBySlug(player.equippedCueSlug) : getCueBySlug("starter-gild");
  const equippedSkin = player ? getTableSkinBySlug(player.equippedTableSkinSlug) : getTableSkinBySlug("classic-emerald");
  const cueStats = cueStatsFromSlug(equippedCue.slug);
  const tableTheme = { feltColor: equippedSkin.feltColor, railAccent: equippedSkin.railAccent };

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [dir, locale]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref) sessionStorage.setItem("gb_ref_code", ref);
  }, []);

  const begin = () => setScreen("game");
  const finish = (winnerName: string) => {
    setWinner(winnerName);
    setScreen("end");
  };
  const lobby = () => setScreen("lobby");

  const openGated = (target: Screen) => {
    if (!user) setScreen(target);
    else if (target === "login-shop") setScreen("shop");
    else setScreen("lobby");
  };

  const copyInvite = async () => {
    if (!player) return;
    const link = `${window.location.origin}/?ref=${player.referralCode}`;
    await navigator.clipboard.writeText(link);
    setInviteCopied(true);
    window.setTimeout(() => setInviteCopied(false), 1600);
  };

  const onDailyBonus = async () => {
    setDailyMsg(null);
    const result = await claimDailyBonus();
    if (!result.ok) setDailyMsg(result.error === "daily_already_claimed" ? t.dailyBonusClaimed : t.shopError);
    else setDailyMsg(t.dailyBonusClaimed);
  };

  if (screen === "game") {
    return (
      <div dir={dir} lang={locale}>
        <GameScreen
          locale={locale}
          names={resolvedNames}
          muted={muted}
          cueStats={cueStats}
          tableTheme={tableTheme}
          onToggleMute={() => setMuted((value) => !value)}
          onEnd={finish}
          onLobby={lobby}
        />
      </div>
    );
  }

  if (screen === "shop" && user && player) {
    return (
      <main className="app-shell" dir={dir} lang={locale}>
        <ShopScreen locale={locale} onBack={lobby} />
      </main>
    );
  }

  if (screen.startsWith("login-")) {
    const feature =
      screen === "login-online" ? t.online :
      screen === "login-ranking" ? t.ranking :
      screen === "login-shop" ? t.shop :
      t.profile;
    return (
      <main className="app-shell" dir={dir} lang={locale}>
        <LoginGate locale={locale} feature={feature} onBack={lobby} />
      </main>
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

          <div className="account-strip">
            {!ready ? (
              <span className="muted-copy">…</span>
            ) : user && player ? (
              <>
                <div className="coin-pill"><span className="coin-icon">◎</span>{player.balance.toLocaleString()} {t.coins}</div>
                <div className="loadout-chips">
                  <span>{t.equippedCue}: {locale === "he" ? equippedCue.nameHe : equippedCue.nameEn}</span>
                  <span>{t.equippedTable}: {locale === "he" ? equippedSkin.nameHe : equippedSkin.nameEn}</span>
                </div>
                <button className="text-btn" onClick={() => void signOut()}>{t.signOut}</button>
              </>
            ) : (
              <button className="secondary-btn auth-btn" onClick={() => void signInWithGoogle()} disabled={!configured}>
                {configured ? t.signInGoogle : t.backendMissing}
              </button>
            )}
          </div>

          {user && player && (
            <div className="bonus-row">
              <button
                className="primary-btn bonus-btn"
                disabled={!player.dailyBonusAvailable}
                onClick={() => void onDailyBonus()}
              >
                {player.dailyBonusAvailable ? t.dailyBonusReady : t.dailyBonusClaimed}
              </button>
              <button className="feature-card ad-card" disabled title={t.rewardedAdTodo}>
                <span>{t.rewardedAd}</span>
                <small>{t.stage3}</small>
              </button>
            </div>
          )}
          {dailyMsg && <p className="bonus-msg">{dailyMsg}</p>}

          <button className="primary-btn local-play" onClick={() => setScreen("versus")}>
            <span className="button-ball">8</span>
            {t.localGame}
          </button>

          <div className="feature-grid">
            <button className="feature-card" onClick={() => openGated("login-online")}>
              <span>{t.online}</span>
              <small>{user ? t.stage3 : t.loginToOpen}</small>
            </button>
            <button className="feature-card" disabled>
              <span>{t.friend}</span>
              <small>{t.stage3}</small>
            </button>
            <button
              className="feature-card"
              onClick={() => (user ? setScreen("shop") : openGated("login-shop"))}
            >
              <span>{t.shop}</span>
              <small>{user ? t.shopTab_cues : t.loginToOpen}</small>
            </button>
            <button className="feature-card" onClick={() => openGated("login-ranking")}>
              <span>{t.ranking}</span>
              <small>{user ? t.stage3 : t.loginToOpen}</small>
            </button>
            <button className="feature-card" disabled>
              <span>{t.friends}</span>
              <small>{t.stage3}</small>
            </button>
          </div>

          {user && player && (
            <div className="referral-panel">
              <strong>{t.inviteFriends}</strong>
              <p className="referral-hint">{t.referralHint}</p>
              <button className="secondary-btn" onClick={() => void copyInvite()}>
                {inviteCopied ? t.inviteCopied : t.inviteCopy}
              </button>
            </div>
          )}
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