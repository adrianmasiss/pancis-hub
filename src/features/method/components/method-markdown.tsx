import { Fragment } from "react";
import {
  parseMarkdown,
  type Block,
  type Inline,
} from "@/features/method/lib/markdown";

/**
 * Pinta un documento del método. Sirve igual en el teléfono y en la
 * computadora: los estilos van en `.method-doc` (globals.css) y toman el
 * color del texto que los rodea, así que se ven bien en ambos temas.
 */
export function MethodMarkdown({ md }: { md: string }) {
  return (
    <div className="method-doc">
      {parseMarkdown(md).map((b, i) => (
        <BlockView key={i} b={b} />
      ))}
    </div>
  );
}

function BlockView({ b }: { b: Block }) {
  switch (b.t) {
    case "h": {
      const Tag = `h${Math.min(6, Math.max(3, b.level + 1))}` as
        "h3" | "h4" | "h5" | "h6";
      return (
        <Tag>
          <Inlines c={b.c} />
        </Tag>
      );
    }
    case "p":
      return (
        <p>
          <Inlines c={b.c} />
        </p>
      );
    case "ul":
      return (
        <ul>
          {b.items.map((it, i) => (
            <li key={i}>
              <Inlines c={it} />
            </li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol start={b.start}>
          {b.items.map((it, i) => (
            <li key={i}>
              <Inlines c={it} />
            </li>
          ))}
        </ol>
      );
    case "table":
      return (
        <div
          className="method-doc-table"
          tabIndex={0}
          role="region"
          aria-label="Tabla"
        >
          <table>
            <thead>
              <tr>
                {b.head.map((c, i) => (
                  <th key={i} scope="col">
                    <Inlines c={c} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j}>
                      <Inlines c={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "quote":
      return (
        <blockquote>
          {b.c.map((x, i) => (
            <BlockView key={i} b={x} />
          ))}
        </blockquote>
      );
    case "code":
      return (
        <pre>
          <code>{b.v}</code>
        </pre>
      );
    case "hr":
      return <hr />;
  }
}

function Inlines({ c }: { c: Inline[] }) {
  return c.map((x, i) => {
    switch (x.t) {
      case "text":
        return <Fragment key={i}>{x.v}</Fragment>;
      case "strong":
        return (
          <strong key={i}>
            <Inlines c={x.c} />
          </strong>
        );
      case "em":
        return (
          <em key={i}>
            <Inlines c={x.c} />
          </em>
        );
      case "code":
        return <code key={i}>{x.v}</code>;
      case "link":
        return /^https?:\/\//.test(x.href) ? (
          <a key={i} href={x.href} target="_blank" rel="noopener noreferrer">
            <Inlines c={x.c} />
          </a>
        ) : (
          <Fragment key={i}>
            <Inlines c={x.c} />
          </Fragment>
        );
    }
  });
}
