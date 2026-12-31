/** crypto.randomUUID só existe em https ou localhost; getRandomValues funciona em qualquer endereço. */
const newKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');

/**
 * Uma chave por conteúdo: reenviar o mesmo carrinho (clique duplo, rede caiu depois do envio) repete a chave e o
 * servidor devolve o mesmo pedido; mudar o carrinho gera outra.
 */
export function createIdempotencyKeys() {
  let last: { content: string; key: string } | null = null;

  return (content: unknown) => {
    const serialized = JSON.stringify(content);
    if (last?.content !== serialized) last = { content: serialized, key: newKey() };
    return last.key;
  };
}
