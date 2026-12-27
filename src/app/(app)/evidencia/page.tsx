import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { redirect } from "next/navigation";
import { EvidenceLayer } from "@/features/evidence/components/evidence-layer";
import { EvidenceRing } from "@/features/evidence/components/evidence-ring";
import { StudyRow } from "@/features/evidence/components/study-row";
import { ConstantRow } from "@/features/evidence/components/constant-row";
import { MethodNews } from "@/features/method/components/method-news";
import {
  getEvidenceArticles,
  getEvidenceLibrary,
  type EvidenceArticle,
} from "@/features/evidence/queries";
import { createClient } from "@/lib/supabase/server";
import { messages } from "@/i18n/es-419";
import { ViewHeader } from "@/components/shared/view-header";
import { isPhone } from "@/lib/device";
import { BackButton } from "@/mobile/ui/back-button";
import { EvidenceList } from "@/mobile/screens/evidence/evidence-list";
import { EvidenceReader } from "@/mobile/screens/evidence/evidence-reader";
import { MethodCredits } from "@/features/method/components/method-credits";

const t = messages.evidence;
const d = messages.dashboard.nutrition;

export const metadata: Metadata = { title: t.title };

/**
 * Evidencia: la biblioteca de contexto del handoff, en sus tres capas.
 *
 * El handoff dibuja las siete fuentes como lomos en un anillo 3D que gira. El
 * anillo no esta aqui todavia, y el propio handoff exige alternativa tabular
 * OBLIGATORIA para cualquier visualizacion 3D: esto es esa alternativa, que es
 * la parte que de verdad comunica. El anillo va encima despues, no debajo.
 *
 * Las tres capas salen de datos reales, no de contenido de muestra:
 * `research_sources`, `formula_versions` con su union, y los objetivos del
 * propio usuario.
 */
export default async function EvidencePage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; ref?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Telefono: biblioteca con busqueda y vista de lectura propias.
  if (await isPhone()) {
    const { id, ref } = await searchParams;
    const articles = await getEvidenceArticles();
    const article = id
      ? articles.find((a) => a.id === id)
      : ref
        ? findByReference(articles, ref)
        : undefined;
    if (article) return <EvidenceReader article={article} />;
    return (
      <div className="m-screen" data-m-fullscreen="">
        <header className="m-step-head">
          <BackButton fallback="/asistente" label="Volver" />
          <h1 className="m-title" style={{ fontSize: 26 }}>
            {messages.nav.evidence}
          </h1>
        </header>
        <div className="m-body" style={{ paddingBottom: 0 }}>
          <MethodNews phone />
        </div>
        <EvidenceList articles={articles} />
        <div className="m-body">
          <MethodCredits phone />
        </div>
      </div>
    );
  }

  const { studies, constants, personal, spines } = await getEvidenceLibrary(
    user.id,
  );

  const fmt = (n: number) => Math.round(n).toLocaleString("es-419");

  const layers = (
    <>
      <EvidenceLayer
        step={1}
        name={t.layers.evidence.name}
        claim={t.layers.evidence.claim}
        caveat={t.layers.evidence.caveat}
        count={t.sourcesCount(studies.length)}
      >
        <ul className="surface-card border-hairline divide-hairline flex flex-col px-5 sm:px-6">
          {studies.map((study) => (
            <StudyRow key={study.id} study={study} />
          ))}
        </ul>
      </EvidenceLayer>

      <EvidenceLayer
        step={2}
        name={t.layers.interpretation.name}
        claim={t.layers.interpretation.claim}
        caveat={t.layers.interpretation.caveat}
      >
        <ul className="surface-card border-hairline flex flex-col px-5 sm:px-6">
          {constants.map((constant) => (
            <ConstantRow key={constant.id} constant={constant} />
          ))}
        </ul>
      </EvidenceLayer>

      <EvidenceLayer
        step={3}
        name={t.layers.personal.name}
        claim={t.layers.personal.claim}
        caveat={t.layers.personal.caveat}
      >
        {personal ? (
          <div className="surface-card flex flex-col gap-4 px-5 py-5 sm:px-6">
            <p className="text-subtle-foreground label-micro">
              {t.targetsFrom(personal.effectiveFrom)}
            </p>
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
              {[
                {
                  label: messages.nutrition.kcal,
                  value: fmt(personal.calories),
                },
                { label: d.protein, value: `${fmt(personal.proteinG)} g` },
                { label: d.carbs, value: `${fmt(personal.carbohydrateG)} g` },
                { label: d.fat, value: `${fmt(personal.fatG)} g` },
                { label: d.fiber, value: `${fmt(personal.fiberG)} g` },
              ].map((item) => (
                <div key={item.label} className="flex flex-col gap-1">
                  <dt className="text-subtle-foreground label-micro">
                    {item.label}
                  </dt>
                  <dd className="num-strong">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : (
          <p className="surface-card text-muted-foreground px-5 py-5 text-[15px] leading-[1.65] sm:px-6">
            {t.noTargets}
          </p>
        )}
      </EvidenceLayer>
    </>
  );

  return (
    <div className="flex flex-col gap-12">
      {/* El encabezado era editorial y centrado, con la frase de portada como
          `<h1>`. Pasa al bloque comun: el titulo nombra la pantalla, como en
          el resto, y la frase baja a ser lo que siempre fue —la entradilla de
          la pagina—, alineada a la izquierda con todo lo demas. */}
      <ViewHeader
        title={messages.nav.evidence}
        meta={t.eyebrow(studies.length, constants.length)}
      >
        <div className="mt-4 flex flex-col gap-3">
          <p className="page-display max-w-[24ch] text-balance">{t.headline}</p>
          <p className="text-muted-foreground max-w-[62ch] text-[15px] leading-[1.65] text-pretty">
            {t.subtitle}
          </p>
        </div>
      </ViewHeader>

      {/* El Método AMS manda sobre la evidencia: va primero. */}
      <Link
        href="/evidencia/metodo"
        className="surface-card border-hairline hover:bg-muted/30 flex items-center gap-4 rounded-2xl px-6 py-5"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="label-micro text-subtle-foreground">
            Documento principal
          </span>
          <span className="text-foreground text-xl font-semibold">
            Método AMS
          </span>
          <span className="text-muted-foreground max-w-[62ch] text-[14px] leading-relaxed">
            La base de todo lo que recomienda la app: principios, fases,
            cálculos, plantillas de rutinas y comidas, y la guía de
            personalización. Los estudios de abajo lo respaldan y matizan.
          </span>
        </span>
        <ChevronRight size={18} className="opacity-50" aria-hidden="true" />
      </Link>

      {/* La Base científica: fichas por tema y el método frente a la ciencia. */}
      <Link
        href="/evidencia/ciencia"
        className="surface-card border-hairline hover:bg-muted/30 -mt-8 flex items-center gap-4 rounded-2xl px-6 py-5"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="label-micro text-subtle-foreground">
            Base científica
          </span>
          <span className="text-foreground text-xl font-semibold">
            Método frente a la ciencia
          </span>
          <span className="text-muted-foreground max-w-[62ch] text-[14px] leading-relaxed">
            Lo que dice la evidencia por tema, con su nivel, y qué reglas del
            método se respaldan, se matizan o se corrigen.
          </span>
        </span>
        <ChevronRight size={18} className="opacity-50" aria-hidden="true" />
      </Link>

      <MethodNews phone={false} />

      {/* El anillo es el resumen en perspectiva; las tres capas de abajo son
          la biblioteca completa y la alternativa tabular que el handoff exige
          para cualquier visualizacion 3D. */}
      <div className="flex flex-col gap-3">
        <EvidenceRing spines={spines} />
        <p className="text-subtle-foreground mx-auto max-w-[52ch] text-center text-[12px] leading-relaxed text-pretty">
          {t.ring.note}
        </p>
      </div>

      {layers}

      <MethodCredits phone={false} />
    </div>
  );
}

/**
 * La cita del copiloto guarda titulo e identificador («PMID …», «DOI …»), no
 * el id de la fuente: se busca por identificador y, si no, por titulo.
 */
function findByReference(
  articles: EvidenceArticle[],
  ref: string,
): EvidenceArticle | undefined {
  const r = ref.trim().toLowerCase();
  return (
    articles.find((a) => a.identifier?.toLowerCase() === r) ??
    articles.find((a) => a.title.toLowerCase() === r)
  );
}
