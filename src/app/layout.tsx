import type { Metadata } from "next";
import Link from "next/link";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { GeistPixelSquare } from "geist/font/pixel";
import "./globals.css";

export const metadata: Metadata = {
  title: "Work and Travel BR",
  description:
    "Guias e análises independentes sobre o Work and Travel nos EUA, escritos por quem está fazendo o programa.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${GeistSans.variable} ${GeistMono.variable} ${GeistPixelSquare.variable}`}
    >
      <body>
        <a className="skip" href="#conteudo">
          Pular para o conteúdo
        </a>
        <header className="site-header">
          <Link href="/" className="wordmark" aria-label="Work and Travel BR, início">
            work<span aria-hidden="true">&amp;</span>travel<span className="wordmark__br">.br</span>
          </Link>
          <nav aria-label="Principal">
            <Link href="/#guias">Guias</Link>
            <Link href="/analises/vagas-2024-2026">Vagas</Link>
          </nav>
        </header>
        <main id="conteudo">{children}</main>
        <footer className="site-footer">
          <p>
            Projeto independente, sem vínculo com agências, sponsors ou governo. Não substitui as
            orientações oficiais do seu sponsor.
          </p>
          <p className="site-footer__ascii" aria-hidden="true">
            {"·  ·  ·  BH ──────────────────────────────▶ USA  ·  ·  ·"}
          </p>
        </footer>
      </body>
    </html>
  );
}
