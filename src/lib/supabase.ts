import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Клиент Supabase. Пока переменные окружения не заданы, приложение работает
 * в демо-режиме на локальных данных (как раньше) — это позволяет показать
 * проект без базы.
 *
 * Подключение: создайте .env.local (см. .env.example) и перезапустите сборку.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseEnabled = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = supabaseEnabled
  ? createClient(url as string, anonKey as string, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/** Понятные пользователю сообщения об ошибках Supabase. */
export function authErrorMessage(error: { message?: string } | null): string {
  const text = error?.message?.toLowerCase() ?? "";
  if (text.includes("invalid login credentials")) return "Неверная почта или пароль";
  if (text.includes("email not confirmed")) return "Подтвердите почту — письмо уже отправлено";
  if (text.includes("user already registered")) return "Аккаунт с такой почтой уже есть";
  if (text.includes("password should be at least")) return "Пароль слишком короткий — минимум 6 символов";
  if (text.includes("rate limit")) return "Слишком много попыток — подождите минуту";
  if (text.includes("failed to fetch")) return "Нет связи с сервером. Проверьте интернет";
  return error?.message ?? "Не удалось выполнить действие";
}
