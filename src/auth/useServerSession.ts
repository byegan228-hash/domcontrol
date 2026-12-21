import { useEffect, useState } from "react";
import { supabase, supabaseEnabled } from "../lib/supabase";
import type { Role } from "../types";

export interface ServerProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: Role;
  complexId?: string;
  apartment?: string;
  position?: string;
}

interface ServerAuthState {
  loading: boolean;
  enabled: boolean;
  profile: ServerProfile | null;
  error: string | null;
}

/**
 * Состояние входа через Supabase. Если база не настроена — возвращает
 * enabled=false, и приложение продолжает работать в демо-режиме.
 */
export function useServerSession(): ServerAuthState {
  const [state, setState] = useState<ServerAuthState>({
    loading: supabaseEnabled,
    enabled: supabaseEnabled,
    profile: null,
    error: null,
  });

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;

    const loadProfile = async (userId: string) => {
      const { data, error } = await supabase!
        .from("profiles")
        .select("id, email, first_name, last_name, phone, role, complex_id, apartment, position")
        .eq("id", userId)
        .maybeSingle();
      if (!mounted) return;
      if (error || !data) {
        // Профиль может появиться чуть позже (триггер регистрации) — повторяем один раз.
        const retry = await supabase!
          .from("profiles")
          .select("id, email, first_name, last_name, phone, role, complex_id, apartment, position")
          .eq("id", userId)
          .maybeSingle();
        if (!mounted) return;
        if (retry.error || !retry.data) {
          setState({
            loading: false,
            enabled: true,
            profile: null,
            error: retry.error?.message ?? "Профиль не найден",
          });
          return;
        }
        const row = retry.data;
        setState({
          loading: false,
          enabled: true,
          profile: {
            id: row.id,
            email: row.email,
            firstName: row.first_name ?? "",
            lastName: row.last_name ?? "",
            phone: row.phone ?? "",
            role: (row.role as Role) ?? "resident",
            complexId: row.complex_id ?? undefined,
            apartment: row.apartment ?? undefined,
            position: row.position ?? "",
          },
          error: null,
        });
        return;
      }
      setState({
        loading: false,
        enabled: true,
        profile: {
          id: data.id,
          email: data.email,
          firstName: data.first_name ?? "",
          lastName: data.last_name ?? "",
          phone: data.phone ?? "",
          role: (data.role as Role) ?? "resident",
          complexId: data.complex_id ?? undefined,
          apartment: data.apartment ?? undefined,
          position: data.position ?? "",
        },
        error: null,
      });
    };

    const bootstrap = async () => {
      // getUser проверяет токен на сервере и надёжно возвращает пользователя
      const { data: userData } = await supabase!.auth.getUser();
      const userId = userData.user?.id;
      if (!mounted) return;
      if (!userId) {
        setState({ loading: false, enabled: true, profile: null, error: null });
        return;
      }
      await loadProfile(userId);
    };
    void bootstrap();

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      const userId = session?.user.id;
      if (!userId) {
        setState({ loading: false, enabled: true, profile: null, error: null });
        return;
      }
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") {
        void loadProfile(userId);
      }
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  return state;
}
