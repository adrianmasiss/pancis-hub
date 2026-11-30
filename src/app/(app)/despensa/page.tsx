import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ViewHeader } from "@/components/shared/view-header";
import { PantryAdd } from "@/features/pantry/components/pantry-add";
import { PantryList } from "@/features/pantry/components/pantry-list";
import { getPantryItems } from "@/features/pantry/queries";
import { createClient } from "@/lib/supabase/server";
import { messages } from "@/i18n/es-419";
import { isPhone } from "@/lib/device";
import { BackButton } from "@/mobile/ui/back-button";
import { PantryMobile } from "@/mobile/screens/pantry/pantry-mobile";

const t = messages.pantry;

export const metadata: Metadata = { title: t.title };

export default async function PantryPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const items = await getPantryItems(user.id);

  if (await isPhone()) {
    return (
      <div className="m-screen" data-m-fullscreen="">
        <header className="m-step-head">
          <BackButton fallback="/nutricion" label="Volver" />
          <h1 className="m-title" style={{ fontSize: 26 }}>
            {t.title}
          </h1>
        </header>
        <PantryMobile items={items} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ViewHeader title={t.title} description={t.description} />
      <PantryAdd />
      <PantryList items={items} />
    </div>
  );
}
