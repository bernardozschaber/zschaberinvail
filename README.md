# zschaberinvail

O **Work and Travel (J-1) nos EUA** em seis fases, por quem está fazendo o programa.

**No ar:** https://bernardozschaber.me/zschaberinvail/ · **Instagram:** [@zschaberinvail](https://www.instagram.com/zschaberinvail/)

- **Mapa de vagas em ASCII:** clique num estado e veja os empregadores de quatro invernos, com salário, datas e moradia. Cada vaga é um cartão-postal em pixel com o logo do lugar no selo
- **Seis fases com missões:** marque o que já fez e ganhe o carimbo. O progresso fica só no seu navegador
- **Guias curtos:** cada documento em 10 segundos, com os detalhes em dobras

> Projeto independente. A Fase 0 tem um link de indicação, identificado como tal. As informações não substituem as orientações oficiais do seu sponsor.

## Rodando

```bash
npm install
npm run dev          # http://localhost:3000
npm run build:pages  # site estático em out/, para /zschaberinvail
```

Cada push na `main` publica o site pelo GitHub Actions.

## Onde fica cada coisa

| Caminho | O quê |
|---|---|
| `content/fases/` | As fases. Missão: `- [ ] Título :: detalhe` |
| `content/guias/`, `content/analises/` | Guias e análise de vagas. `rapido` no topo é o resumo de 10 segundos |
| `src/data/vagas.ts` | Vagas por temporada, só fatos das listas |
| `src/data/marcas.ts` | Logo e cenário de cada empregador |
| `src/lib/cenas.ts` | Os cartões-postais, desenhados em código |
| `src/components/AsciiUSMap.tsx` | O mapa |

Os logos em `public/logos/` são marcas das respectivas empresas e só identificam o local de trabalho.
