"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { publicSupabaseConfigured } from "@/lib/supabase/env";
import type { PlayerEconomySnapshot } from "@/lib/economy/coins";

type AuthContextValue = {
  ready: boolean;
  configured: boolean;
  user: User | null;
  player: PlayerEconomySnapshot | null;
  refreshPlayer: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  claimDailyBonus: () => Promise<{ ok: boolean; error?: string }>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = publicSupabaseConfigured();
  const supabase = useMemo(() => (configured ? createSupabaseBrowserClient() : null), [configured]);
  const [ready, setReady] = useState(!configured);
  const [user, setUser] = useState<User | null>(null);
  const [player, setPlayer] = useState<PlayerEconomySnapshot | null>(null);

  const loadPlayer = useCallback(async (_userId: string) => {
    const response = await fetch("/api/player", { credentials: "include" });
    if (!response.ok) {
      setPlayer(null);
      return;
    }
    const body = (await response.json()) as { player: PlayerEconomySnapshot };
    setPlayer(body.player);

    const pendingRef = typeof window !== "undefined" ? sessionStorage.getItem("gb_ref_code") : null;
    if (pendingRef) {
      await fetch("/api/referral/attach", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: pendingRef }),
      });
      sessionStorage.removeItem("gb_ref_code");
    }
  }, []);

  const refreshPlayer = useCallback(async () => {
    if (!user) {
      setPlayer(null);
      return;
    }
    await loadPlayer(user.id);
  }, [loadPlayer, user]);

  useEffect(() => {
    if (!supabase) return;

    void supabase.auth.getSession().then(({ data }) => {
      const nextUser = data.session?.user ?? null;
      setUser(nextUser);
      if (!nextUser) setPlayer(null);
      else void loadPlayer(nextUser.id);
      setReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (!nextUser) setPlayer(null);
      else void loadPlayer(nextUser.id);
    });
    return () => listener.subscription.unsubscribe();
  }, [loadPlayer, supabase]);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=/` },
    });
  }, [supabase]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setPlayer(null);
  }, [supabase]);

  const claimDailyBonus = useCallback(async () => {
    const response = await fetch("/api/daily-bonus", { method: "POST", credentials: "include" });
    const body = (await response.json()) as { player?: PlayerEconomySnapshot; error?: string };
    if (!response.ok) return { ok: false, error: body.error ?? "failed" };
    if (body.player) setPlayer(body.player);
    return { ok: true };
  }, []);

  const value: AuthContextValue = {
    ready,
    configured,
    user,
    player,
    refreshPlayer,
    signInWithGoogle,
    signOut,
    claimDailyBonus,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth requires AuthProvider");
  return ctx;
}