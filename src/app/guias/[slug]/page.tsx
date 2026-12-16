import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DocView from "@/components/DocView";
import { listDocs, readDoc } from "@/lib/content";

export function generateStaticParams() {
  return listDocs("guias").map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: PageProps<"/guias/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const doc = readDoc("guias", slug);
  return { title: `${doc.titulo} · Work and Travel BR`, description: doc.resumo };
}

export default async function Page({ params }: PageProps<"/guias/[slug]">) {
  const { slug } = await params;
  if (!listDocs("guias").some((d) => d.slug === slug)) notFound();
  return <DocView doc={readDoc("guias", slug)} colecao="guias" />;
}
