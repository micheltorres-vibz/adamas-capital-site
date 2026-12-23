# Landing page `/simulacao` Implementation Plan

> **For agentic workers:** execução nativa nesta sessão (superpowers:executing-plans).

**Goal:** publicar `/simulacao`, sem a moldura do site, com formulário de cinco passos que gera lead nos destinos atuais.

**Architecture:** a rota declara `staticData.semMoldura`; `__root.tsx` lê a marca e omite Header, Footer e chat. O roteiro (objetivos, escalas, prazos, schema) fica num módulo puro, usado pela tela e pela rota de API; o servidor monta o lead e consulta o radar.

**Tech Stack:** TanStack Start, React 19, Tailwind 4, zod, vitest.

**Spec:** `docs/superpowers/specs/2026-12-23-landing-simulacao-design.md`

## Global Constraints

- Nome e sobrenome e WhatsApp com DDD, com as validações de `whatsapp.ts`.
- Nada pessoal no dataLayer; nunca administradora nem grupo no navegador.
- Funil `landing-simulacao`; endpoint `/api/simulacao/landing`.

## Review Focus

- Duplo toque no envio: um lead só.
- Falha de rede ou 429: respostas ficam na tela.
- Trocar o objetivo depois de voltar: valor do objetivo anterior não vai no lead.
- Radar indisponível: o lead entra mesmo assim e a carta omite os grupos.
- Aviso de cookies no celular: não impede de escolher a primeira opção.

## Tasks

- [x] **1. Roteiro e lead.** `src/lib/landing/roteiro.ts` (OBJETIVOS, PRAZOS, ESCALAS_LANDING, `pedidoLandingSchema`, ENDPOINT_LANDING), `src/lib/leads/landing.server.ts` (`registrarLanding(pedido, origem, agora?) → { novo, grupos: number | null }`), `src/routes/api/simulacao.landing.ts`; `FunilSite` ganha o slug. Testes em `src/routes/api/simulacao.landing.test.ts`; contrato em `exemplos-central.json`.
- [x] **2. Sem moldura.** `staticData.semMoldura` em `__root.tsx`; as demais páginas seguem com Header, Footer e chat.
- [x] **3. Página.** `src/routes/simulacao.tsx`, `src/components/landing/{Formulario,CartaIlustrativa,Faixa}.tsx`; foto em WebP em `public/simulacao/`; `noindex`.
- [x] **4. Verificação.** Tipos, lint, testes, build e navegador em 375, 768 e 1366 px.
- [x] **5. Documentação.** `docs/leads-e-attemics.md`, `docs/google-tag-manager.md`, `DESIGN.md`.
