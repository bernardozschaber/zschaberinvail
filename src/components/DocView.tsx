import Link from "next/link";
import type { Components } from "react-markdown";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Colecao, Doc } from "@/lib/content";
import { faseDoGuia } from "@/lib/fases";

/** Converte links entre arquivos .md em rotas do site. */
function resolveHref(href: string, colecao: Colecao) {
  if (/^https?:\/\//.test(href) || href.startsWith("#")) return href;
  const m = href.match(/^(?:\.\.\/(guias|analises)\/)?([\w-]+)\.md(#.*)?$/);
  if (!m) return href;
  return `/${m[1] ?? colecao}/${m[2]}${m[3] ?? ""}`;
}

/** Separa a abertura do guia das seções "##", que viram dobras. */
function dobrar(body: string) {
  const [abertura, ...blocos] = body.split(/^## /m);
  const secoes = blocos.map((b) => {
    const fim = b.indexOf("\n");
    return { titulo: b.slice(0, fim).trim(), texto: b.slice(fim + 1) };
  });
  return { abertura, secoes };
}

export default function DocView({
  doc,
  colecao,
}: {
  doc: Doc;
  colecao: Colecao;
}) {
  const fase = faseDoGuia(doc.slug);
  const { abertura, secoes } = dobrar(doc.body);
  const components: Components = {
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
  };
  const md = (texto: string) => (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {texto}
    </ReactMarkdown>
  );
  return (
    <article className="doc">
      <header className="doc__head">
        <Link href={fase ? `/fases/${fase.slug}` : "/"} className="doc__back">
          {fase ? `Fase ${fase.numero}: ${fase.nome}` : "Início"}
        </Link>
        {doc.atualizado && (
          <p className="doc__meta">Atualizado em {doc.atualizado}</p>
        )}
      </header>
      <div className="prose">{md(abertura)}</div>
      {doc.rapido.length > 0 && (
        <section className="rapido" aria-labelledby="rapido">
          <h2 id="rapido">Em 10 segundos</h2>
          <ol>
            {doc.rapido.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ol>
        </section>
      )}
      <div className="dobras">
        {secoes.map((s) => (
          <details key={s.titulo} className="dobra">
            <summary>
              <h2>{s.titulo}</h2>
            </summary>
            <div className="prose">{md(s.texto)}</div>
          </details>
        ))}
      </div>
    </article>
  );
}
