import { describe, expect, it, vi } from "vitest";

import { isolarHistoricoDoChat } from "./chat-historico";

const URL_ATUAL = "https://adamascapital.com.br/";

function montar(estado: object = { __TSR_key: "a", __TSR_index: 2 }) {
  const nativo = vi.fn();
  const substituir = vi.fn();
  const doRoteador = vi.fn();
  const history = Object.create({ pushState: nativo, replaceState: substituir });
  history.state = estado;
  history.pushState = doRoteador;
  let ouvinte: (e: unknown) => void = () => {};
  const style = { scrollBehavior: "" };
  const chat = { isOpen: true, closeChat: vi.fn() };
  const janela = {
    history,
    location: { href: URL_ATUAL },
    document: { documentElement: { style } },
    addEventListener: (_: string, f: (e: unknown) => void) => (ouvinte = f),
    removeEventListener: vi.fn(),
    __waiWidgetInstances: [chat],
  };
  const desfazer = isolarHistoricoDoChat(janela as never, () => "a");
  const voltar = (state: unknown) => {
    const evento = { state, stopImmediatePropagation: vi.fn() };
    ouvinte(evento);
    return evento.stopImmediatePropagation.mock.calls.length > 0;
  };
  return { nativo, substituir, doRoteador, history, chat, style, voltar, desfazer };
}

describe("histórico do chat", () => {
  it("abrir o chat não passa pelo roteador e herda a chave da página", () => {
    const { nativo, doRoteador, history } = montar();
    history.pushState({ chatOpen: true }, "", URL_ATUAL);
    expect(doRoteador).not.toHaveBeenCalled();
    expect(nativo).toHaveBeenCalledWith(
      { __TSR_key: "a", __TSR_index: 2, chatOpen: true },
      "",
      URL_ATUAL,
    );
  });

  it("navegação do site continua com o roteador", () => {
    const { nativo, doRoteador, history, desfazer } = montar();
    history.pushState({ __TSR_key: "b" }, "", "/radar-de-grupos");
    expect(doRoteador).toHaveBeenCalledTimes(1);
    history.pushState(null, "", URL_ATUAL);
    expect(doRoteador).toHaveBeenCalledTimes(1);
    expect(nativo).not.toHaveBeenCalled();
    desfazer();
    expect(history.pushState).toBe(doRoteador);
  });

  it("voltar na mesma página fecha o chat sem avisar o roteador", () => {
    const { chat, voltar } = montar();
    expect(voltar({ __TSR_key: "a" })).toBe(true);
    expect(chat.closeChat).toHaveBeenCalledTimes(1);
  });

  it("limpa a marca do chat que ficou de antes de recarregar", () => {
    const { substituir } = montar({ __TSR_key: "a", chatOpen: true });
    expect(substituir).toHaveBeenCalledWith({ __TSR_key: "a" }, "");
    expect(montar().substituir).not.toHaveBeenCalled();
  });

  it("desliga a rolagem suave só enquanto o chat está aberto", () => {
    const { history, chat, style, voltar } = montar();
    history.pushState({ chatOpen: true }, "", URL_ATUAL);
    expect(style.scrollBehavior).toBe("auto");
    chat.closeChat.mockImplementation(() => expect(style.scrollBehavior).toBe("auto"));
    voltar({ __TSR_key: "a" });
    expect(chat.closeChat).toHaveBeenCalled();
    expect(style.scrollBehavior).toBe("");
  });

  it("voltar para outra página, ou sem chave, fica com o roteador", () => {
    const { chat, voltar } = montar();
    expect(voltar({ __TSR_key: "b" })).toBe(false);
    expect(voltar(null)).toBe(false);
    expect(chat.closeChat).not.toHaveBeenCalled();
  });
});
