import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Colecao, Doc } from "@/lib/content";

/** Converte links entre arquivos .md em rotas do site. */
function resolveHref(href: string, colecao: Colecao) {
  if (/^https?:\/\//.test(href) || href.startsWith("#")) return href;
  const m = href.match(/^(?:\.\.\/(guias|analises)\/)?([\w-]+)\.md(#.*)?$/);
  if (!m) return href;
  return `/${m[1] ?? colecao}/${m[2]}${m[3] ?? ""}`;
}

export default function DocView({ doc, colecao }: { doc: Doc; colecao: Colecao }) {
  return (
    <article className="doc">
      <header className="doc__head">
        <Link href={colecao === "guias" ? "/#guias" : "/"} className="doc__back">
          {colecao === "guias" ? "Todos os guias" : "Início"}
        </Link>
        {doc.atualizado && <p className="doc__meta">Atualizado em {doc.atualizado}</p>}
      </header>
      <div className="prose">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            a: ({ href = "", children }) => {
              const to = resolveHref(href, colecao);
              return to.startsWith("/") ? (
                <Link href={to}>{children}</Link>
              ) : (
                <a href={to} target="_blank" rel="noreferrer">
                  {children}
                </a>
              );
            },
            table: ({ children }) => (
              <div className="table-wrap">
                <table>{children}</table>
              </div>
            ),
          }}
        >
          {doc.body}
        </ReactMarkdown>
      </div>
    </article>
  );
}
