import { createServerFn } from "@tanstack/react-start";

import { consultarEstoque } from "@/lib/contempladas/estoque.server";

export const listarCartas = createServerFn({ method: "GET" }).handler(() => consultarEstoque());
