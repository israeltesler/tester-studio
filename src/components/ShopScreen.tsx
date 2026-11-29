"use client";

import { useState } from "react";
import type { Locale } from "@/config/game";
import { cueCatalog, getCueBySlug, getTableSkinBySlug, tableSkinCatalog } from "@/config/catalog";
import { economyConfig } from "@/config/economy";
import { translations } from "@/i18n/translations";
import { useAuth } from "@/contexts/AuthContext";

type Tab = "cues" | "tables" | "stakes";

type Props = {
  locale: Locale;
  onBack: () => void;
};

export function ShopScreen({ locale, onBack }: Props) {
  const t = translations[locale];
  const { player, refreshPlayer } = useAuth();
  const [tab, setTab] = useState<Tab>("cues");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (!player) return null;

  const nameForCue = (slug: string) => {
    const item = getCueBySlug(slug);
    return locale === "he" ? item.nameHe : item.nameEn;
  };
  const nameForSkin = (slug: string) => {
    const item = getTableSkinBySlug(slug);
    return locale === "he" ? item.nameHe : item.nameEn;
  };

  const purchase = async (kind: "cue" | "table_skin" | "high_stake", slug?: string) => {
    setBusy(slug ?? kind);
    setMessage(null);
    const response = await fetch("/api/shop/purchase", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, slug }),
    });
    const body = (await response.json()) as { error?: string };
    if (!response.ok) setMessage(body.error === "insufficient_coins" ? t.insufficientCoins : t.shopError);
    else await refreshPlayer();
    setBusy(null);
  };

  const equip = async (kind: "cue" | "table_skin", slug: string) => {
    setBusy(slug);
    await fetch("/api/shop/equip", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, slug }),
    });
    await refreshPlayer();
    setBusy(null);
  };

  return (
    <section className="shop-screen">
      <button className="text-btn back-btn" onClick={onBack}>← {t.back}</button>
      <div className="shop-header">
        <h1>{t.shop}</h1>
        <div className="coin-pill"><span className="coin-icon">◎</span>{player.balance.toLocaleString()}</div>
      </div>

      <div className="shop-tabs">
        {(["cues", "tables", "stakes"] as const).map((key) => (
          <button key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>
            {t[`shopTab_${key}` as keyof typeof t]}
          </button>
        ))}
      </div>

      {message && <p className="shop-message">{message}</p>}

      {tab === "cues" && (
        <div className="shop-grid">
          {cueCatalog.map((cue) => {
            const owned = player.ownedCueSlugs.includes(cue.slug);
            const equipped = player.equippedCueSlug === cue.slug;
            return (
              <article key={cue.slug} className={`shop-card ${equipped ? "equipped" : ""}`}>
                <h3>{locale === "he" ? cue.nameHe : cue.nameEn}</h3>
                <ul className="stat-line">
                  <li>{t.aimStat}: ×{cue.aimLineMultiplier.toFixed(2)}</li>
                  <li>{t.powerStat}: ×{cue.powerMaxMultiplier.toFixed(2)}</li>
                  <li>{t.spinStat}: ×{cue.spinMultiplier.toFixed(2)}</li>
                </ul>
                <p className="price">{cue.price === 0 ? t.included : `${cue.price} ${t.coins}`}</p>
                <div className="shop-actions">
                  {owned ? (
                    <button className="secondary-btn" disabled={equipped || busy === cue.slug} onClick={() => void equip("cue", cue.slug)}>
                      {equipped ? t.equipped : t.equip}
                    </button>
                  ) : (
                    <button className="primary-btn" disabled={busy === cue.slug} onClick={() => void purchase("cue", cue.slug)}>{t.buy}</button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {tab === "tables" && (
        <div className="shop-grid">
          {tableSkinCatalog.map((skin) => {
            const owned = player.ownedTableSkinSlugs.includes(skin.slug);
            const equipped = player.equippedTableSkinSlug === skin.slug;
            return (
              <article key={skin.slug} className={`shop-card ${equipped ? "equipped" : ""}`}>
                <div className="skin-swatch" style={{ background: `#${skin.feltColor.toString(16).padStart(6, "0")}` }} />
                <h3>{locale === "he" ? skin.nameHe : skin.nameEn}</h3>
                <p className="price">{skin.price === 0 ? t.included : `${skin.price} ${t.coins}`}</p>
                <div className="shop-actions">
                  {owned ? (
                    <button className="secondary-btn" disabled={equipped || busy === skin.slug} onClick={() => void equip("table_skin", skin.slug)}>
                      {equipped ? t.equipped : t.equip}
                    </button>
                  ) : (
                    <button className="primary-btn" disabled={busy === skin.slug} onClick={() => void purchase("table_skin", skin.slug)}>{t.buy}</button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {tab === "stakes" && (
        <article className="shop-card stakes-card">
          <h3>{t.highStakeTable}</h3>
          <p>{t.highStakeDesc}</p>
          <p className="price">{economyConfig.highStakeTableUnlockCost} {t.coins}</p>
          {player.highStakeUnlocked ? (
            <span className="unlocked-badge">{t.unlocked}</span>
          ) : (
            <button className="primary-btn" disabled={busy === "high_stake"} onClick={() => void purchase("high_stake")}>{t.unlock}</button>
          )}
        </article>
      )}

      <p className="loadout-summary">
        {t.currentLoadout}: {nameForCue(player.equippedCueSlug)} · {nameForSkin(player.equippedTableSkinSlug)}
      </p>
    </section>
  );
}