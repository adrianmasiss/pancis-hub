import { cache } from "react";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import { authCookieOptions, REMEMBER_COOKIE } from "./remember";

export async function createClient() {
  const cookieStore = await cookies();
  const remember = cookieStore.get(REMEMBER_COOKIE)?.value !== "1";

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(
                name,
                value,
                authCookieOptions(options, remember),
              ),
            );
          } catch {
            // Llamado desde un Server Component: el proxy refresca la sesion.
          }
        },
      },
    },
  );
}

/** Usuario autenticado, cacheado dentro de la misma petición RSC. */
export const getAuthUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/** Datos base del perfil compartidos entre el layout y las páginas de la petición. */
export const getAppProfile = cache(async (userId: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select(
      "display_name, onboarding_completed_at, avatar_storage_path, unit_system, timezone, method_profile",
    )
    .eq("id", userId)
    .maybeSingle();
  return data;
});
