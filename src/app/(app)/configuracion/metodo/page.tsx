import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isPhone } from "@/lib/device";
import { ViewHeader } from "@/components/shared/view-header";
import { parseMethodProfile } from "@/features/method/lib/profile";
import { MethodProfileEditor } from "@/features/method/components/method-profile-editor";

export const metadata: Metadata = { title: "Tu perfil del método" };

/** Las preguntas del Método AMS que faltan en el perfil (Guía §2). */
export default async function MethodProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase
    .from("profiles")
    .select("method_profile")
    .eq("id", user.id)
    .single();
  const initial = parseMethodProfile(data?.method_profile);

  if (await isPhone()) return <MethodProfileEditor initial={initial} phone />;

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-8">
      <ViewHeader
        title="Tu perfil del método"
        meta="Método AMS · Guía de personalización §2"
      />
      <div className="surface-card border-hairline rounded-2xl px-6 py-6">
        <MethodProfileEditor initial={initial} phone={false} />
      </div>
    </div>
  );
}
