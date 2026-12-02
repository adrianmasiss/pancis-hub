import { renderToBuffer } from "@react-pdf/renderer";
import { NextResponse, type NextRequest } from "next/server";
import { loadPlanPdfData } from "@/features/method/pdf/data";
import { brandLogo, brandMark, LOGO_RATIO } from "@/features/method/pdf/logo";
import {
  PDF_TEMPLATES,
  PlanPdf,
  type PdfTemplateId,
} from "@/features/method/pdf/templates";
import { pdfThemeForRequest } from "@/features/method/pdf/request-theme";
import { createClient } from "@/lib/supabase/server";

// Leer fuentes del disco y teñir el logo con sharp: Node, no Edge.
export const runtime = "nodejs";

/**
 * PDF del plan de comidas activo (Guía §5.4.6), en la plantilla elegida y
 * con el color de la persona: el acento del teléfono si lo pide desde el
 * teléfono, la paleta de Configuración si lo pide desde la computadora.
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // Se abre desde un enlace («Ver», «Descargar»): los fallos llevan a una
  // pantalla de la app, no a un JSON en una pestaña en blanco.
  const back = (path: string) =>
    NextResponse.redirect(new URL(path, request.url));
  if (!user) return back("/login");

  const asked = request.nextUrl.searchParams.get("plantilla");
  const template: PdfTemplateId =
    PDF_TEMPLATES.find((t) => t.id === asked)?.id ?? "clasica";

  const data = await loadPlanPdfData(supabase, user.id);
  if (!data) return back("/nutricion?vista=plan");

  const theme = await pdfThemeForRequest();

  // En la nocturna el logo va sobre carbón: «Pancis» en claro.
  const [logo, mark] = await Promise.all([
    brandLogo(
      template === "nocturna" ? theme.fill : theme.ink,
      template === "nocturna" ? "#F2F0EC" : "#1B1B1F",
    ),
    brandMark(template === "nocturna" ? theme.fill : theme.ink),
  ]);

  let pdf: Buffer;
  try {
    pdf = await renderToBuffer(
      <PlanPdf
        template={template}
        data={data}
        theme={theme}
        assets={{ logo, mark, logoRatio: LOGO_RATIO }}
      />,
    );
  } catch (error) {
    console.error("PDF del plan", error);
    return back(`/nutricion/pdf?fallo=${template}`);
  }

  const slug = data.planName
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${request.nextUrl.searchParams.get("ver") === "1" ? "inline" : "attachment"}; filename="pancis-hub-${slug || "plan"}-${template}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
