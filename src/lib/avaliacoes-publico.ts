/**
 * O pedaço das avaliações que a tela também precisa.
 *
 * `lib/avaliacoes.ts` começa com `server-only`, que é proposital: ele lê o
 * banco com a chave de serviço e não pode ser puxado para o navegador por
 * descuido. Mas o formulário de avaliação roda no navegador e precisa saber
 * uma coisa de lá — qual é o identificador da loja.
 *
 * Então a constante mora aqui, sem segredo nenhum junto, e os dois lados
 * importam deste arquivo. É o jeito de os dois concordarem sem afrouxar a
 * trava do outro.
 */

/**
 * O identificador reservado da avaliação da loja.
 *
 * Avaliação sempre foi de uma peça, e a coluna `slug` é obrigatória. Em vez de
 * criar uma tabela nova, a avaliação da loja ocupa este slug: a chave única
 * (pedido, slug) passa a significar "uma avaliação da loja por pedido", que é
 * exatamente a regra certa, e nada no banco precisou mudar.
 *
 * Os dois sublinhados existem para não colidir: o endereço de uma peça é
 * gerado por `slugifica`, que só produz letras minúsculas, números e hífen.
 * Nenhuma peça pode cair neste nome por acidente.
 */
export const SLUG_DA_LOJA = "__loja";
