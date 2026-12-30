import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";
import { PROTOTIPO_RUTA, prototipoHabilitado } from "@/prototipo/habilitado";

export async function proxy(request: NextRequest) {
  // El prototipo no usa la sesión ni la base: pasa sin tocar Supabase, y en
  // producción no existe (404).
  const { pathname } = request.nextUrl;
  if (
    pathname === PROTOTIPO_RUTA ||
    pathname.startsWith(`${PROTOTIPO_RUTA}/`)
  ) {
    return prototipoHabilitado()
      ? NextResponse.next()
      : new NextResponse(null, { status: 404 });
  }
  // El maniquí 3D del prototipo, que no tiene sesión. Solo donde el
  // prototipo existe: en producción el modelo sigue pidiendo sesión.
  if (prototipoHabilitado() && pathname.startsWith("/anatomy/")) {
    return NextResponse.next();
  }
  return await updateSession(request);
}

export const config = {
  matcher: [
    // Todo excepto estaticos e imagenes.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
