/* eslint-disable jsx-a11y/alt-text -- <Image> de react-pdf dibuja dentro del PDF: no es una imagen HTML ni acepta alt. */
import path from "node:path";
import {
  Document,
  Font,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";
import type { PdfMeal, PlanPdfData } from "./data";
import { mix, PDF_CARBON, type PdfTheme } from "./theme";

/**
 * Las tres plantillas del PDF del plan (Guía §5.4.6). Todas llevan el logo y
 * el color que la persona eligió en la app; cambian el uso:
 * - «Clásica»: papel blanco y tablas, para leer y guardar.
 * - «Nocturna»: el carbón de la app con el acento encendido, para el teléfono.
 * - «Nevera»: una hoja con tarjetas grandes, para pegar en la cocina.
 *
 * Tipografía de la marca: Karrik (titulares), Manrope (texto) y Saira
 * (cifras), en instancias estáticas TTF (react-pdf no lee variables). Esas
 * fuentes no traen «→», «≈» ni «✓»: no usarlos aquí.
 */
export { PDF_TEMPLATES, type PdfTemplateId } from "./templates-list";
import type { PdfTemplateId } from "./templates-list";

const FONTS = path.join(process.cwd(), "src/features/method/pdf/fonts");
let registered = false;
function registerFonts() {
  if (registered) return;
  registered = true;
  Font.register({
    family: "Manrope",
    fonts: [
      { src: path.join(FONTS, "Manrope-Regular.ttf"), fontWeight: 400 },
      { src: path.join(FONTS, "Manrope-SemiBold.ttf"), fontWeight: 600 },
      { src: path.join(FONTS, "Manrope-ExtraBold.ttf"), fontWeight: 800 },
    ],
  });
  Font.register({
    family: "Saira",
    fonts: [
      { src: path.join(FONTS, "Saira-SemiBold.ttf"), fontWeight: 600 },
      { src: path.join(FONTS, "Saira-Bold.ttf"), fontWeight: 700 },
    ],
  });
  Font.register({
    family: "Karrik",
    src: path.join(FONTS, "Karrik-Regular.ttf"),
  });
  // Sin guiones de corte: los nombres de alimentos se leen enteros.
  Font.registerHyphenationCallback((word) => [word]);
}

/** Como en la app: «2.073», con separador también en miles de 4 cifras. */
const n = (x: number) =>
  Math.round(x).toLocaleString("es-ES", { useGrouping: "always" });

export type PdfAssets = { logo: Buffer; mark: Buffer; logoRatio: number };

type Props = {
  data: PlanPdfData;
  theme: PdfTheme;
  assets: PdfAssets;
};

function subtitle(d: PlanPdfData): string {
  return [d.person, d.phase, d.date].filter(Boolean).join(" · ");
}

function Footer({
  color,
  mark,
  theme,
}: {
  color: string;
  mark: Buffer;
  theme: PdfTheme;
}) {
  return (
    <View
      fixed
      style={{
        position: "absolute",
        left: 40,
        right: 40,
        bottom: 22,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
      }}
    >
      <Image src={{ data: mark, format: "png" }} style={{ height: 10 }} />
      <Text style={{ fontFamily: "Manrope", fontSize: 7.5, color, flex: 1 }}>
        {`Pancis Hub · Método AMS · color ${theme.label}`}
      </Text>
      <Text
        style={{ fontFamily: "Saira", fontWeight: 600, fontSize: 7.5, color }}
        render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
      />
    </View>
  );
}

// ---------------------------------------------------------------- Clásica

function Classic({ data: d, theme: t, assets }: Props) {
  const ink = "#1B1B1F";
  const muted = "#6E6E76";
  const rule = "#E6E4E1";
  const s = StyleSheet.create({
    page: {
      fontFamily: "Manrope",
      fontSize: 9.5,
      color: ink,
      paddingTop: 36,
      paddingBottom: 52,
      paddingHorizontal: 40,
      backgroundColor: "#FFFFFF",
    },
    eyebrow: {
      fontSize: 7.5,
      fontWeight: 800,
      letterSpacing: 1.4,
      textTransform: "uppercase",
      color: t.ink,
    },
    h1: { fontFamily: "Karrik", fontSize: 26, marginTop: 6, lineHeight: 1.1 },
    sub: { fontSize: 9, color: muted, marginTop: 4 },
    hero: {
      flexDirection: "row",
      marginTop: 18,
      borderTopWidth: 2,
      borderTopColor: t.ink,
      borderBottomWidth: 1,
      borderBottomColor: rule,
    },
    heroCell: {
      flex: 1,
      paddingVertical: 10,
      paddingRight: 8,
    },
    heroNum: { fontFamily: "Saira", fontWeight: 700, fontSize: 22 },
    heroLabel: { fontSize: 7.5, color: muted, marginTop: 1 },
    meal: { marginTop: 16 },
    mealHead: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingBottom: 5,
      borderBottomWidth: 1,
      borderBottomColor: ink,
    },
    time: {
      fontFamily: "Saira",
      fontWeight: 600,
      fontSize: 8.5,
      color: t.ink,
      backgroundColor: t.soft,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 4,
    },
    mealName: { fontWeight: 800, fontSize: 11, flex: 1 },
    num: { fontFamily: "Saira", fontWeight: 600, textAlign: "right" },
    row: {
      flexDirection: "row",
      paddingVertical: 4,
      borderBottomWidth: 0.5,
      borderBottomColor: rule,
    },
    colName: { flex: 1, paddingRight: 6 },
    colG: { width: 50 },
    colM: { width: 38 },
    head: { fontSize: 7, color: muted, fontWeight: 600 },
    sectionTitle: {
      fontFamily: "Karrik",
      fontSize: 15,
      marginTop: 22,
      marginBottom: 6,
    },
    note: { fontSize: 9, lineHeight: 1.5, color: "#33333A" },
  });

  const cols = (
    a: string,
    b: string,
    c: string,
    dd: string,
    e: string,
    f: string,
    style: Style,
    numStyle: Style,
  ) => (
    <>
      <Text style={[s.colName, style]}>{a}</Text>
      <Text style={[s.colG, numStyle]}>{b}</Text>
      <Text style={[s.colM, numStyle]}>{c}</Text>
      <Text style={[s.colM, numStyle]}>{dd}</Text>
      <Text style={[s.colM, numStyle]}>{e}</Text>
      <Text style={[s.colM, numStyle]}>{f}</Text>
    </>
  );

  return (
    <Document title={`${d.planName} · Pancis Hub`} author="Pancis Hub">
      <Page size="A4" style={s.page}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Image
            src={{ data: assets.logo, format: "png" }}
            style={{ height: 22, width: 22 * assets.logoRatio }}
          />
          <Text
            style={{ flex: 1, textAlign: "right", fontSize: 8, color: muted }}
          >
            Plan de comidas
          </Text>
        </View>
        <View style={{ marginTop: 26 }}>
          <Text style={s.eyebrow}>Tu plan del Método AMS</Text>
          <Text style={s.h1}>{d.planName}</Text>
          <Text style={s.sub}>{subtitle(d)}</Text>
        </View>

        <View style={s.hero}>
          {(
            [
              ["kcal", d.totals.kcal, d.targets?.kcal, ""],
              ["Proteína", d.totals.p, d.targets?.p, " g"],
              ["Carbohidratos", d.totals.c, d.targets?.c, " g"],
              ["Grasa", d.totals.f, d.targets?.f, " g"],
            ] as const
          ).map(([label, v, goal, unit]) => (
            <View key={label} style={s.heroCell}>
              <Text style={s.heroNum}>
                {n(v)}
                <Text style={{ fontSize: 10 }}>{unit}</Text>
              </Text>
              <Text style={s.heroLabel}>
                {label}
                {goal ? ` · meta ${n(goal)}${unit}` : ""}
              </Text>
            </View>
          ))}
        </View>

        {d.meals.map((m) => (
          <View key={m.name} style={s.meal} wrap={false}>
            <View style={s.mealHead}>
              {m.time ? <Text style={s.time}>{m.time}</Text> : null}
              <Text style={s.mealName}>{m.name}</Text>
              <Text style={[s.num, { fontSize: 10 }]}>{n(m.kcal)} kcal</Text>
            </View>
            <View style={[s.row, { borderBottomColor: rule }]}>
              {cols("Alimento", "Gramos", "kcal", "P", "C", "G", s.head, {
                ...s.head,
                textAlign: "right",
              })}
            </View>
            {m.items.map((it, i) => (
              <View key={i} style={s.row}>
                {cols(
                  it.name,
                  `${n(it.grams)} g`,
                  n(it.kcal),
                  n(it.p),
                  n(it.c),
                  n(it.f),
                  {},
                  s.num,
                )}
              </View>
            ))}
            <View style={[s.row, { borderBottomWidth: 0 }]}>
              {cols(
                "Total de la comida",
                "",
                n(m.kcal),
                n(m.p),
                n(m.c),
                n(m.f),
                { fontWeight: 800, color: t.ink },
                { ...s.num, color: t.ink, fontWeight: 700 },
              )}
            </View>
          </View>
        ))}

        <View
          wrap={false}
          style={{
            marginTop: 18,
            padding: 12,
            borderRadius: 6,
            backgroundColor: t.soft,
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 14,
          }}
        >
          <Text style={{ fontWeight: 800, color: t.ink, width: "100%" }}>
            Total del día
          </Text>
          {(
            [
              ["kcal", n(d.totals.kcal)],
              ["Proteína", `${n(d.totals.p)} g`],
              ["Carbohidratos", `${n(d.totals.c)} g`],
              ["Grasa", `${n(d.totals.f)} g · ${n(d.totals.fatPct)} %`],
              [
                "Fibra",
                `${n(d.totals.fiber)} g (meta ${d.fiberRange[0]}–${d.fiberRange[1]})`,
              ],
            ] as const
          ).map(([k, v]) => (
            <View key={k}>
              <Text style={{ fontSize: 7.5, color: muted }}>{k}</Text>
              <Text style={[s.num, { textAlign: "left", fontSize: 11 }]}>
                {v}
              </Text>
            </View>
          ))}
        </View>
        <Text style={[s.eyebrow, { marginTop: 26 }]} minPresenceAhead={120}>
          Para la semana
        </Text>
        <Extras
          data={d}
          s={s}
          theme={t}
          muted={muted}
          rule={rule}
          dark={false}
        />
        <Footer color={muted} mark={assets.mark} theme={t} />
      </Page>
    </Document>
  );
}

/** Nota de proteína, cocinar para 3 días, equivalencias y comer afuera. */
function Extras({
  data: d,
  s,
  theme: t,
  muted,
  rule,
  dark,
}: {
  data: PlanPdfData;
  s: { sectionTitle: Style; note: Style };
  theme: PdfTheme;
  muted: string;
  rule: string;
  dark: boolean;
}) {
  const accent = dark ? t.fill : t.ink;
  return (
    <>
      {d.proteinNote ? (
        <View wrap={false}>
          <Text style={s.sectionTitle}>Sobre la proteína</Text>
          <Text style={s.note}>{d.proteinNote}</Text>
        </View>
      ) : null}

      {d.prep.length > 0 ? (
        <View wrap={false}>
          <Text style={s.sectionTitle}>Cocinar para 3 días</Text>
          <Text style={[s.note, { color: muted, marginBottom: 6 }]}>
            Cocina de una vez lo de tres días. El crudo es aproximado.
          </Text>
          {d.prep.map((p) => (
            <View
              key={p.name}
              style={{
                flexDirection: "row",
                paddingVertical: 4,
                borderBottomWidth: 0.5,
                borderBottomColor: rule,
              }}
            >
              <Text style={{ flex: 1 }}>{p.name}</Text>
              <Text
                style={{
                  fontFamily: "Saira",
                  fontWeight: 600,
                  width: 90,
                  textAlign: "right",
                }}
              >
                {n(p.cookedG)} g cocido
              </Text>
              <Text
                style={{
                  fontFamily: "Saira",
                  fontWeight: 600,
                  width: 90,
                  textAlign: "right",
                  color: accent,
                }}
              >
                {p.rawG ? `~${n(p.rawG)} g crudo` : "igual"}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {d.equivalences.length > 0 ? (
        <View>
          <Text style={s.sectionTitle}>Equivalencias</Text>
          <Text style={[s.note, { color: muted, marginBottom: 6 }]}>
            Cambia un alimento por otro de la misma fila sin recalcular nada.
          </Text>
          {d.equivalences.map((e) => (
            <View key={e.role} wrap={false} style={{ marginBottom: 8 }}>
              <Text style={{ fontWeight: 800, fontSize: 9 }}>
                {e.role}{" "}
                <Text style={{ fontWeight: 400, color: muted }}>
                  · {e.keeps}
                </Text>
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: 4,
                  marginTop: 4,
                }}
              >
                {e.options.map((o, i) => (
                  <Text
                    key={o.name}
                    style={{
                      fontSize: 8.5,
                      paddingHorizontal: 7,
                      paddingVertical: 3,
                      borderRadius: 10,
                      borderWidth: i === 0 ? 0 : 0.75,
                      borderColor: dark ? mix(t.fill, PDF_CARBON, 0.45) : rule,
                      backgroundColor:
                        i === 0 ? (dark ? t.fill : t.ink) : "transparent",
                      color:
                        i === 0 ? (dark ? t.onFill : "#FFFFFF") : undefined,
                    }}
                  >
                    {n(o.grams)} g {o.name.toLowerCase()}
                  </Text>
                ))}
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {d.eatingOut ? (
        <View wrap={false}>
          <Text style={s.sectionTitle}>Comer afuera</Text>
          <Text style={s.note}>{d.eatingOut}</Text>
        </View>
      ) : null}
    </>
  );
}

// --------------------------------------------------------------- Nocturna

function Night({ data: d, theme: t, assets }: Props) {
  const fg = "#F2F0EC";
  const muted = "#9A979F";
  const card = "#1E1E22";
  const rule = "#2C2C31";
  const s = StyleSheet.create({
    page: {
      fontFamily: "Manrope",
      fontSize: 9.5,
      color: fg,
      backgroundColor: PDF_CARBON,
      paddingTop: 36,
      paddingBottom: 52,
      paddingHorizontal: 40,
    },
    sectionTitle: {
      fontFamily: "Karrik",
      fontSize: 15,
      marginTop: 20,
      marginBottom: 6,
      color: fg,
    },
    note: { fontSize: 9, lineHeight: 1.5, color: "#D6D3CE" },
  });
  const macro = (label: string, v: number, goal?: number) => (
    <View
      key={label}
      style={{
        flex: 1,
        borderWidth: 1,
        borderColor: mix(t.fill, PDF_CARBON, 0.5),
        borderRadius: 10,
        paddingVertical: 8,
        paddingHorizontal: 10,
      }}
    >
      <Text style={{ fontSize: 7.5, color: muted }}>{label}</Text>
      <Text
        style={{
          fontFamily: "Saira",
          fontWeight: 700,
          fontSize: 16,
          color: fg,
        }}
      >
        {n(v)} g
      </Text>
      {goal ? (
        <Text style={{ fontSize: 7, color: muted }}>meta {n(goal)} g</Text>
      ) : null}
    </View>
  );
  return (
    <Document title={`${d.planName} · Pancis Hub`} author="Pancis Hub">
      <Page size="A4" style={s.page}>
        <Image
          src={{ data: assets.logo, format: "png" }}
          style={{ height: 20, width: 20 * assets.logoRatio }}
        />
        <View
          style={{
            marginTop: 28,
            flexDirection: "row",
            alignItems: "flex-end",
            gap: 18,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={{ fontFamily: "Karrik", fontSize: 24, lineHeight: 1.1 }}
            >
              {d.planName}
            </Text>
            <Text style={{ fontSize: 9, color: muted, marginTop: 4 }}>
              {subtitle(d)}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text
              style={{
                fontFamily: "Saira",
                fontWeight: 700,
                fontSize: 52,
                color: t.fill,
                lineHeight: 1.15,
              }}
            >
              {n(d.totals.kcal)}
            </Text>
            <Text style={{ fontSize: 8, color: muted }}>
              kcal al día{d.targets ? ` · meta ${n(d.targets.kcal)}` : ""}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 16 }}>
          {macro("Proteína", d.totals.p, d.targets?.p)}
          {macro("Carbohidratos", d.totals.c, d.targets?.c)}
          {macro("Grasa", d.totals.f, d.targets?.f)}
          <View
            style={{
              flex: 1,
              borderRadius: 10,
              paddingVertical: 8,
              paddingHorizontal: 10,
              backgroundColor: t.softDark,
            }}
          >
            <Text style={{ fontSize: 7.5, color: muted }}>Fibra · grasa</Text>
            <Text
              style={{ fontFamily: "Saira", fontWeight: 700, fontSize: 16 }}
            >
              {n(d.totals.fiber)} g
            </Text>
            <Text style={{ fontSize: 7, color: muted }}>
              grasa {n(d.totals.fatPct)} % de las kcal
            </Text>
          </View>
        </View>

        {d.meals.map((m) => (
          <NightMeal
            key={m.name}
            m={m}
            t={t}
            card={card}
            rule={rule}
            muted={muted}
          />
        ))}
        <Text
          minPresenceAhead={120}
          style={{
            marginTop: 26,
            fontSize: 7.5,
            fontWeight: 800,
            letterSpacing: 1.4,
            textTransform: "uppercase",
            color: t.fill,
          }}
        >
          Para la semana
        </Text>
        <Extras data={d} s={s} theme={t} muted={muted} rule={rule} dark />
        <Footer color={muted} mark={assets.mark} theme={t} />
      </Page>
    </Document>
  );
}

function NightMeal({
  m,
  t,
  card,
  rule,
  muted,
}: {
  m: PdfMeal;
  t: PdfTheme;
  card: string;
  rule: string;
  muted: string;
}) {
  return (
    <View
      wrap={false}
      style={{
        marginTop: 12,
        backgroundColor: card,
        borderRadius: 12,
        padding: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
        {m.time ? (
          <Text
            style={{
              fontFamily: "Saira",
              fontWeight: 700,
              fontSize: 12,
              color: t.fill,
            }}
          >
            {m.time}
          </Text>
        ) : null}
        <Text style={{ fontWeight: 800, fontSize: 11.5, flex: 1 }}>
          {m.name}
        </Text>
        <Text style={{ fontFamily: "Saira", fontWeight: 600, fontSize: 10 }}>
          {n(m.kcal)} kcal
        </Text>
      </View>
      <View style={{ marginTop: 6 }}>
        {m.items.map((it, i) => (
          <View
            key={i}
            style={{
              flexDirection: "row",
              paddingVertical: 3.5,
              borderTopWidth: i === 0 ? 0 : 0.5,
              borderTopColor: rule,
            }}
          >
            <Text
              style={{
                fontFamily: "Saira",
                fontWeight: 600,
                width: 52,
                color: t.fill,
              }}
            >
              {n(it.grams)} g
            </Text>
            <Text style={{ flex: 1 }}>{it.name}</Text>
            <Text
              style={{
                fontFamily: "Saira",
                fontWeight: 600,
                color: muted,
                fontSize: 8.5,
              }}
            >
              {n(it.kcal)} kcal · P {n(it.p)} · C {n(it.c)} · G {n(it.f)}
            </Text>
          </View>
        ))}
      </View>
      <Text
        style={{ fontSize: 8, color: muted, marginTop: 5, textAlign: "right" }}
      >
        Proteína {n(m.p)} g · Carbohidratos {n(m.c)} g · Grasa {n(m.f)} g
      </Text>
    </View>
  );
}

// ----------------------------------------------------------------- Nevera

function Fridge({ data: d, theme: t, assets }: Props) {
  const ink = "#1B1B1F";
  const muted = "#6E6E76";
  return (
    <Document title={`${d.planName} · Pancis Hub`} author="Pancis Hub">
      <Page
        size="A4"
        style={{
          fontFamily: "Manrope",
          fontSize: 10,
          color: ink,
          backgroundColor: "#FFFFFF",
          paddingTop: 30,
          paddingBottom: 30,
          paddingLeft: 52,
          paddingRight: 32,
        }}
      >
        {/* Franja de color a la izquierda: se ve de lejos en la nevera. */}
        <View
          fixed
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: 18,
            backgroundColor: t.fill,
          }}
        />
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: "Karrik", fontSize: 22 }}>
              Mi día de comidas
            </Text>
            <Text style={{ fontSize: 8.5, color: muted, marginTop: 2 }}>
              {d.planName}
              {d.person ? ` · ${d.person}` : ""}
            </Text>
          </View>
          <Image
            src={{ data: assets.logo, format: "png" }}
            style={{ height: 18, width: 18 * assets.logoRatio }}
          />
        </View>

        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 10,
            marginTop: 18,
          }}
        >
          {d.meals.map((m) => (
            <View
              key={m.name}
              wrap={false}
              style={{
                width: "48.5%",
                borderWidth: 1.25,
                borderColor: ink,
                borderRadius: 14,
                padding: 12,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "baseline" }}>
                <Text
                  style={{
                    fontFamily: "Saira",
                    fontWeight: 700,
                    fontSize: 22,
                    color: t.ink,
                    flex: 1,
                  }}
                >
                  {m.time ?? "--:--"}
                </Text>
                <Text
                  style={{
                    fontFamily: "Saira",
                    fontWeight: 600,
                    fontSize: 9,
                    color: muted,
                  }}
                >
                  {n(m.kcal)} kcal
                </Text>
              </View>
              <Text style={{ fontWeight: 800, fontSize: 12, marginTop: 1 }}>
                {m.name}
              </Text>
              <View style={{ marginTop: 8, gap: 4 }}>
                {m.items.map((it, i) => (
                  <View key={i} style={{ flexDirection: "row", gap: 6 }}>
                    <Text
                      style={{
                        fontFamily: "Saira",
                        fontWeight: 700,
                        width: 48,
                        textAlign: "right",
                      }}
                    >
                      {n(it.grams)} g
                    </Text>
                    <Text style={{ flex: 1 }}>{it.name}</Text>
                  </View>
                ))}
              </View>
              <View
                style={{
                  marginTop: 8,
                  paddingTop: 6,
                  borderTopWidth: 0.75,
                  borderTopColor: "#DDDAD6",
                  flexDirection: "row",
                  gap: 10,
                }}
              >
                {(
                  [
                    ["P", m.p],
                    ["C", m.c],
                    ["G", m.f],
                  ] as const
                ).map(([k, v]) => (
                  <Text key={k} style={{ fontSize: 8.5, color: muted }}>
                    {k}{" "}
                    <Text
                      style={{
                        fontFamily: "Saira",
                        fontWeight: 600,
                        color: ink,
                      }}
                    >
                      {n(v)} g
                    </Text>
                  </Text>
                ))}
              </View>
            </View>
          ))}
        </View>

        <View
          wrap={false}
          style={{
            marginTop: 14,
            backgroundColor: t.fill,
            borderRadius: 14,
            paddingVertical: 12,
            paddingHorizontal: 16,
            flexDirection: "row",
            alignItems: "center",
            gap: 18,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 8, color: t.onFill }}>Total del día</Text>
            <Text
              style={{
                fontFamily: "Saira",
                fontWeight: 700,
                fontSize: 26,
                color: t.onFill,
              }}
            >
              {n(d.totals.kcal)} kcal
            </Text>
          </View>
          {(
            [
              ["Proteína", d.totals.p],
              ["Carbos", d.totals.c],
              ["Grasa", d.totals.f],
              ["Fibra", d.totals.fiber],
            ] as const
          ).map(([k, v]) => (
            <View key={k}>
              <Text style={{ fontSize: 8, color: t.onFill }}>{k}</Text>
              <Text
                style={{
                  fontFamily: "Saira",
                  fontWeight: 700,
                  fontSize: 14,
                  color: t.onFill,
                }}
              >
                {n(v)} g
              </Text>
            </View>
          ))}
        </View>
        {d.equivalences.length > 0 ? (
          <Text
            style={{
              fontSize: 8,
              color: muted,
              marginTop: 10,
              lineHeight: 1.5,
            }}
          >
            Cambios sin recalcular:{" "}
            {d.equivalences
              .map((e) =>
                e.options
                  .slice(0, 3)
                  .map((o) => `${n(o.grams)} g ${o.name.toLowerCase()}`)
                  .join(" = "),
              )
              .join("   ·   ")}
          </Text>
        ) : null}
      </Page>
    </Document>
  );
}

export function PlanPdf({
  template,
  ...props
}: Props & { template: PdfTemplateId }) {
  registerFonts();
  if (template === "nocturna") return <Night {...props} />;
  if (template === "nevera") return <Fridge {...props} />;
  return <Classic {...props} />;
}
