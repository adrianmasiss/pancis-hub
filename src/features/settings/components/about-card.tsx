import { Section } from "@/components/shared/section";
import { DSF_URL, METHOD_CREDITS } from "@/features/method/credits";
import {
  KB_UPDATED,
  KB_VERSION,
} from "@/features/method/knowledge/version.generated";

/**
 * «Acerca de» en Configuración (escritorio): los créditos del método
 * (especificación §10, obligatorio) y del modelo 3D (CC BY 4.0 pide nombrar
 * al autor y enlazar la licencia). En el teléfono vive en el perfil.
 */
export function AboutCard() {
  const date = new Date(`${KB_UPDATED}T12:00:00`).toLocaleDateString("es-419", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return (
    <Section title="Acerca de" description="Créditos y versión del método.">
      <div
        className="flex flex-col gap-3 text-[14px] leading-relaxed"
        data-testid="creditos-metodo"
      >
        <p className="text-pretty">
          {METHOD_CREDITS}{" "}
          <a
            href={DSF_URL}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2"
          >
            dsfcoaching.com
          </a>
        </p>
        <p
          className="text-muted-foreground text-[13px]"
          data-testid="kb-version"
        >
          Base del método {KB_VERSION} · actualizada el {date}
        </p>
        <p className="text-muted-foreground text-[13px] text-pretty">
          Modelo 3D «Muscle body» de{" "}
          <a
            href="https://sketchfab.com/DB3D2534"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2"
          >
            DB3D2534
          </a>
          , bajo licencia{" "}
          <a
            href="https://creativecommons.org/licenses/by/4.0/deed.es"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2"
          >
            CC BY 4.0
          </a>
          . Adaptado para Pancis Hub: geometría simplificada y materiales
          propios.
        </p>
      </div>
    </Section>
  );
}
