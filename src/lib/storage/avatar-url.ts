import type { createClient } from "@/lib/supabase/server";

const AVATAR_URL_TTL_MS = 45 * 60 * 1000;
const MAX_AVATAR_CACHE = 500;
const avatarCache = new Map<string, { url: string; expiresAt: number }>();

/** URL firmada de la foto de perfil (bucket privado `avatars`), o null. */
export async function resolveAvatarUrl(
  supabase: Awaited<ReturnType<typeof createClient>>,
  avatarStoragePath: string | null,
): Promise<string | null> {
  if (!avatarStoragePath) return null;

  const now = Date.now();
  const cached = avatarCache.get(avatarStoragePath);
  if (cached && cached.expiresAt > now) {
    return cached.url;
  }

  const { data } = await supabase.storage
    .from("avatars")
    .createSignedUrl(avatarStoragePath, 3600);
  const url = data?.signedUrl ?? null;
  if (url) {
    if (avatarCache.size >= MAX_AVATAR_CACHE) {
      const oldest = avatarCache.keys().next().value;
      if (oldest) avatarCache.delete(oldest);
    }
    avatarCache.set(avatarStoragePath, {
      url,
      expiresAt: now + AVATAR_URL_TTL_MS,
    });
  }
  return url;
}
