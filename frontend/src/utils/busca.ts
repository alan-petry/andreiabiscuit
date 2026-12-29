/** Minúsculas e sem acentos, para "jose" encontrar "José". */
export function normalizar(texto?: string | null) {
  return (texto || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/** Verdadeiro se cada palavra digitada aparece em alguma parte do texto. */
export function contemBusca(texto: string | null | undefined, busca: string) {
  const alvo = normalizar(texto);
  return normalizar(busca).split(/\s+/).every((palavra) => alvo.includes(palavra));
}
