import { Suspense } from "react";
import { notFound } from "next/navigation";
import { prototipoHabilitado } from "@/prototipo/habilitado";
import { PantallaHoy } from "@/prototipo/pantallas/hoy";
import { PantallaEntrenar } from "@/prototipo/pantallas/entrenar";
import { PantallaSesion } from "@/prototipo/pantallas/sesion";
import { PantallaNutricion } from "@/prototipo/pantallas/nutricion";
import { PantallaProgreso } from "@/prototipo/pantallas/progreso";
import { PantallaTu } from "@/prototipo/pantallas/tu";
import {
  PantallaBienvenida,
  PantallaCuestionario,
  PantallaRecorrido,
  PantallaRegistro,
} from "@/prototipo/pantallas/primer-uso";

const PANTALLAS: Record<string, () => React.ReactNode> = {
  "": PantallaHoy,
  entrenar: PantallaEntrenar,
  sesion: PantallaSesion,
  nutricion: PantallaNutricion,
  progreso: PantallaProgreso,
  tu: PantallaTu,
  registro: PantallaRegistro,
  recorrido: PantallaRecorrido,
  cuestionario: PantallaCuestionario,
  bienvenida: PantallaBienvenida,
};

export default async function PrototipoPage({
  params,
}: {
  params: Promise<{ ruta?: string[] }>;
}) {
  if (!prototipoHabilitado()) notFound();
  const { ruta = [] } = await params;
  const Pantalla = PANTALLAS[ruta.join("/")];
  if (!Pantalla) notFound();
  return (
    <Suspense fallback={null}>
      <Pantalla />
    </Suspense>
  );
}
