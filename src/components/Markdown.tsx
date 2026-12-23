import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** Markdown dos conteúdos. `linha` tira o parágrafo em volta, para usar dentro de botões. */
export default function Markdown({
  children,
  linha,
}: {
  children: string;
  linha?: boolean;
}) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={linha ? { p: ({ children: c }) => <>{c}</> } : undefined}
    >
      {children}
    </ReactMarkdown>
  );
}
