import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requestCopilotNotify } from "@/features/assistant/reply-notify";

/*
  «Sali de la app mientras el copiloto contestaba»: el telefono lo manda con
  navigator.sendBeacon al pasar a segundo plano (una Server Action no se
  puede mandar asi, y es lo unico que el navegador garantiza enviar mientras
  la pagina se congela). La sesion va en las cookies.
*/

const bodySchema = z.object({ requestId: z.uuid() });

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  await requestCopilotNotify(parsed.data.requestId, user.id);
  return new NextResponse(null, { status: 204 });
}
