import * as React from "react";

const LAZY = Symbol.for("react.lazy");

type LazyNode = { $$typeof: symbol; _payload: PromiseLike<unknown> };

function isThenableLazy(node: unknown): node is LazyNode {
  if (!node || typeof node !== "object") return false;
  const lazy = node as { $$typeof?: unknown; _payload?: unknown };
  return (
    lazy.$$typeof === LAZY &&
    typeof lazy._payload === "object" &&
    lazy._payload !== null &&
    "then" in lazy._payload
  );
}

/**
 * Desenvuelve los hijos «perezosos» que manda un componente de servidor antes
 * de entregarlos al `Slot` de Radix (D-E2E-02).
 *
 * Cuando un componente de servidor pasa `<Link>` como hijo de un `Button`
 * cliente con `asChild`, React Flight puede mandar ese hijo en un trozo
 * aparte del streaming; llega como `react.lazy`, y a veces como un lazy que
 * apunta a OTRO lazy. Radix (react-slot 1.3.0) desenvuelve solo un nivel: con
 * dos, no ve un elemento y lanza «Slot failed to slot onto its children».
 * Depende de cómo se parta el payload, así que fallaba según cuánto contenido
 * tuviera la página (en /nutricion, con varias comidas sueltas).
 *
 * `use` resuelve cada nivel: si el trozo ya llegó devuelve su valor; si no,
 * suspende, igual que hace Radix con el primer nivel.
 */
export function useSlotChild(
  asChild: boolean,
  children: React.ReactNode,
): React.ReactNode {
  if (!asChild) return children;
  let current: unknown = children;
  // Cota de seguridad: nunca se han visto más de dos niveles.
  for (let depth = 0; depth < 8 && isThenableLazy(current); depth++) {
    current = React.use(current._payload);
  }
  return current as React.ReactNode;
}
