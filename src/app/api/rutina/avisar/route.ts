import { NextResponse } from "next/server";
import { z } from "zod";
import { requestRoutineNotify } from "@/features/training/generate-actions";

/*
  «Salí de la app mientras se armaba la rutina»: el navegador lo manda con
  navigator.sendBeacon al pasar a segundo plano (una Server Action no se
  puede mandar así). La sesión va en las cookies; sin sesión no hace nada.
*/
const bodySchema = z.object({ jobId: z.uuid() });

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });
  await requestRoutineNotify(parsed.data.jobId);
  return new NextResponse(null, { status: 204 });
}
