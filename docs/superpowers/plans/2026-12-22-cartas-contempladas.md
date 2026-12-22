# Cartas contempladas: plano

**Goal:** publicar o estoque de `v_site_contempladas` em `/cartas-contempladas`, com interesse por carta no Attemics.
**Spec:** `docs/superpowers/specs/2026-12-22-cartas-contempladas-design.md`
**Execução:** nesta sessão, com revisão independente ao final.

## Restrições

- Leitura só no servidor, prazo de 6 s por pedido, cache de 1 h, falha fora do cache.
- Linha fora do contrato é descartada e registrada no log.
- Nada de parceiro, administradora, saldo devedor ou taxa de transferência.

## Foco da revisão

- Centavos (`13709.5`) aparecem; valores inteiros saem sem centavos.
- Endereço com filtro inválido cai no padrão, sem erro.
- Carta reservada ou fora do estoque no envio: o lead entra e o cartão diz a situação.
- Supabase fora do ar no envio: o lead entra mesmo assim.
- Referência de sessão desconhecida: a página volta a pedir o contato.

## Tarefas

1. `lib/contempladas/cartas.ts` (contrato, filtros, ordem) e `estoque.server.ts` (`carregarCartas()`), reaproveitando de `mercado/supabase.server.ts` a leitura paginada e a memória. Testes de ambos.
2. `lib/leads/carta.ts` (esquema), `lib/leads/carta.server.ts` (`registrarInteresseNaCarta()`) e `POST /api/carta/interesse`. Testes da rota com pasta temporária e Attemics falso.
3. Rota da página, `components/contempladas/`, menu, rodapé, registro de páginas e links das perguntas frequentes.
4. Verificação no navegador, com destino falso para os leads; `docs/integracao-supabase.md`, `docs/leads-e-attemics.md`, `docs/google-tag-manager.md`, `docs/seo-geo-aio.md` e `DESIGN.md`.
