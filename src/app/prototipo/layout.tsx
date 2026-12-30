import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prototipoHabilitado } from "@/prototipo/habilitado";
import { ArmazonPrototipo } from "@/prototipo/armazon";

export const metadata: Metadata = {
  title: "Prototipo",
  robots: { index: false, follow: false },
};

/**
 * Prototipo navegable de la navegación nueva (rama ux-prototipo). Solo en
 * vistas previas y en local: en producción no existe. Sin sesión y sin base.
 */
export default function PrototipoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!prototipoHabilitado()) notFound();
  return <ArmazonPrototipo>{children}</ArmazonPrototipo>;
}
