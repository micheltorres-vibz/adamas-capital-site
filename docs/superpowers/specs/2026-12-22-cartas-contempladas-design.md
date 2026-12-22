# Cartas contempladas: desenho

Aprovado pelo Michel em 22/12/2026.

**Por quê:** mostrar o estoque de cartas e transformar o interesse em atendimento, com o lead no Attemics.

**Página:** `/cartas-contempladas`, no menu Oportunidades.

- Lista com crédito, entrada, parcelas, tipo, situação e Ref. Adamas, sem arredondar nem recalcular valores.
- Disponíveis primeiro, reservadas depois (com selo, sem botão). As maiores cartas estão reservadas: ordenar só por valor abriria a página com o que não se pode comprar.
- Filtros por tipo, faixa de crédito, entrada, parcela e reservadas; ordenação; a lista cresce aos poucos.
- "Tenho interesse" abre nome e WhatsApp na própria carta. O lead vai ao painel SITE ADAMAS com a Ref. e os valores.
- Abaixo da lista: como funciona a compra, cuidados, avisos e links para as perguntas frequentes.
- Falha de leitura: aviso de indisponibilidade e contato.

**Limites:** nunca citar o parceiro de origem nem a administradora; leitura só no servidor, pela `v_site_contempladas`; sem testes no Attemics de produção; publicar só com o ok do Michel.

**Alternativas descartadas:** formulário de contato atual (só e-mail, sem lead no Attemics) e link direto para o WhatsApp (perde quem não envia a mensagem).

**Decisões do construtor:**

- Os filtros ficam no endereço e agem sobre a lista já carregada.
- Quem já deixou o contato na mesma sessão não o digita de novo: a nova carta entra como anotação no mesmo cartão do Attemics.
- O lead nunca é recusado porque a carta mudou de situação; o cartão registra a situação no momento do pedido.
- O aviso "avise-me se voltar" das reservadas fica fora: exigiria um processo de aviso que não existe.
