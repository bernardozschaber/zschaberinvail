# Work and Travel BR

Guias e análises independentes para quem vai fazer **Work and Travel (J-1) nos EUA**, escritos por quem fez o programa.

> Projeto independente. Não é afiliado a nenhuma agência, sponsor ou órgão do governo. As informações não substituem as orientações oficiais do seu sponsor.

## Conteúdo

### Guias (`content/guias/`)
| Guia | Para quê |
|---|---|
| [Checklist completo](content/guias/00-checklist-completo.md) | O processo inteiro, na ordem certa |
| [DS-2019](content/guias/ds-2019.md) | Como ler e conferir o documento do sponsor |
| [I-901 (SEVIS)](content/guias/i-901-sevis.md) | Como pagar a taxa SEVIS |
| [Visto J-1 / DS-160](content/guias/visto-j1-ds160.md) | Formulário, taxas e entrevista |
| [Placement Agreement](content/guias/placement-agreement.md) | O que olhar antes de assinar com o empregador |
| [I-94](content/guias/i-94.md) | Registro de entrada nos EUA |
| [SSN](content/guias/ssn.md) | Social Security Number |
| [Impostos](content/guias/impostos.md) | W-4, paycheck, W-2 e declaração |

### Análises (`content/analises/`)
| Análise | Para quê |
|---|---|
| [Vagas 2024/25 e 2025/26](content/analises/vagas-2024-2026.md) | Salários, moradia, estados e ranking de empregadores por saldo líquido |

## Rodando o site

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # build de produção
```

Next.js (App Router). Os guias e análises em `content/` viram páginas automaticamente.

- `src/components/AsciiGlobe.tsx`: globo em ASCII (canvas), com d3-geo e world-atlas
- `src/data/cidades.ts`: cidades marcadas no globo (adicione novas aqui)
- `src/app/globals.css`: tokens de cor e tipografia (fern green `#4F7942`, família Geist)

## Próximos passos
- Mais cidades no globo
- Busca e assistente (RAG) apoiados neste conteúdo, sempre citando a fonte
