import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DocView from "@/components/DocView";
import { listDocs, readDoc } from "@/lib/content";

export function generateStaticParams() {
  return listDocs("analises").map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: PageProps<"/analises/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const doc = readDoc("analises", slug);
  return { title: `${doc.titulo} · Work and Travel BR`, description: doc.resumo };
}

export default async function Page({ params }: PageProps<"/analises/[slug]">) {
  const { slug } = await params;
  if (!listDocs("analises").some((d) => d.slug === slug)) notFound();
  return <DocView doc={readDoc("analises", slug)} colecao="analises" />;
}
