import { DSF_URL, METHOD_CREDITS } from "@/features/method/credits";
import {
  KB_UPDATED,
  KB_VERSION,
} from "@/features/method/knowledge/version.generated";

const fmtDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("es-419", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/**
 * Los créditos del método y la versión de la base (especificación §10). Se
 * muestran tal cual: el texto lo fija la especificación, no se resume.
 */
export function MethodCredits({
  phone,
  showVersion = true,
}: {
  phone: boolean;
  showVersion?: boolean;
}) {
  const version = showVersion ? (
    <p
      className={phone ? "m-sub" : "text-subtle-foreground text-[12px]"}
      data-testid="kb-version"
    >
      Base del método {KB_VERSION} · actualizada el {fmtDate(KB_UPDATED)}
    </p>
  ) : null;

  if (phone)
    return (
      <div className="m-about-body" data-testid="creditos-metodo">
        <p>{METHOD_CREDITS}</p>
        <p>
          <a href={DSF_URL} target="_blank" rel="noreferrer">
            dsfcoaching.com
          </a>
        </p>
        {version}
      </div>
    );

  return (
    <section
      className="surface-card border-hairline flex flex-col gap-2 rounded-2xl px-6 py-5"
      aria-label="Créditos"
      data-testid="creditos-metodo"
    >
      <p className="label-micro text-subtle-foreground">Créditos</p>
      <p className="text-muted-foreground max-w-[70ch] text-[14px] leading-relaxed text-pretty">
        {METHOD_CREDITS}{" "}
        <a
          href={DSF_URL}
          target="_blank"
          rel="noreferrer"
          className="text-foreground underline underline-offset-2"
        >
          dsfcoaching.com
        </a>
      </p>
      {version}
    </section>
  );
}
