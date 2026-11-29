"use client";

import type { Locale } from "@/config/game";
import { translations } from "@/i18n/translations";
import { useAuth } from "@/contexts/AuthContext";

type Props = {
  locale: Locale;
  onBack: () => void;
  feature: string;
};

export function LoginGate({ locale, onBack, feature }: Props) {
  const t = translations[locale];
  const { configured, signInWithGoogle } = useAuth();

  return (
    <section className="versus-screen">
      <button className="text-btn back-btn" onClick={onBack}>← {t.back}</button>
      <p className="eyebrow">{feature}</p>
      <h1>{t.signInTitle}</h1>
      <p className="auth-copy">{t.signInBody}</p>
      {!configured ? (
        <p className="auth-warning">{t.backendMissing}</p>
      ) : (
        <button className="primary-btn" onClick={() => void signInWithGoogle()}>{t.signInGoogle}</button>
      )}
    </section>
  );
}