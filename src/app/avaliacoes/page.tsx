import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import Reveal from "@/components/Reveal";
import Stars from "@/components/Stars";
import {
  avaliacoesDaLoja,
  avaliacoesRecentesDePecas,
  resumo,
  type Avaliacao,
} from "@/lib/avaliacoes";
import { site } from "@/lib/site";

/**
 * O que os clientes dizem.
 *
 * As avaliações já existiam, uma a uma, dentro da página de cada peça. Quem
 * nunca comprou não chega lá: ele quer saber se a loja entrega antes de
 * escolher o que comprar, e para isso precisava abrir sete páginas e somar de
 * cabeça.
 *
 * Aqui elas aparecem juntas — primeiro as da loja, que falam de atendimento e
 * prazo, depois as das peças, que falam do acabamento.
 *
 * Não há dados estruturados de nota nesta página, de propósito. O Google não
 * aceita a nota que um site dá a si mesmo para montar as estrelinhas do
 * resultado, e marcar isso mesmo assim é o tipo de esperteza que rende
 * penalidade manual. As estrelinhas que a loja ganha vêm das avaliações de
 * produto, na página de cada peça, onde elas são permitidas.
 */

export const metadata: Metadata = {
  title: "Avaliações de quem comprou",
  description:
    "O que os clientes da Moldarte 3D dizem sobre as peças, o atendimento, o " +
    "prazo e a embalagem. Avaliações de quem comprou de verdade.",
  alternates: { canonical: "/avaliacoes" },
};

export const revalidate = 300;

function Cartao({ a, peca }: { a: Avaliacao; peca?: string }) {
  const quando = new Date(a.criado_em).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="glass h-full rounded-2xl p-6">
      <Stars rating={a.nota} size={15} />

      {a.comentario && (
        <p className="mt-3 text-sm leading-relaxed text-silver-200">
          {a.comentario}
        </p>
      )}

      {Boolean(a.fotos?.length) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {a.fotos!.slice(0, 3).map((f) => (
            // Foto de cliente, não de estúdio: sem recorte esperto, sem
            // tratamento. É o que faz ela valer mais que a foto do catálogo.
            <img
              key={f.url}
              src={f.url}
              alt=""
              loading="lazy"
              className="h-20 w-20 rounded-lg object-cover"
            />
          ))}
        </div>
      )}

      <p className="mt-4 text-xs text-muted">
        <strong className="text-silver-400">{a.nome}</strong> · {quando}
        {peca && (
          <>
            {" · "}
            <Link
              href={`/produto/${peca}`}
              className="text-cyan-400 underline-offset-2 hover:underline"
            >
              ver a peça
            </Link>
          </>
        )}
      </p>
    </div>
  );
}

export default async function AvaliacoesPage() {
  const [daLoja, dasPecas] = await Promise.all([
    avaliacoesDaLoja(),
    avaliacoesRecentesDePecas(),
  ]);

  const notaDaLoja = resumo(daLoja);
  const notaDasPecas = resumo(dasPecas);
  const nenhuma = daLoja.length === 0 && dasPecas.length === 0;

  return (
    <>
      <PageHeader
        eyebrow="Quem comprou"
        title="O que dizem da Moldarte"
        description={
          notaDaLoja
            ? `Nota ${notaDaLoja.nota.toFixed(1).replace(".", ",")} de 5 em ${notaDaLoja.quantas} ${notaDaLoja.quantas === 1 ? "avaliação" : "avaliações"} da loja. Só quem comprou consegue avaliar — o convite vai por e-mail depois da entrega.`
            : "Só quem comprou consegue avaliar: o convite vai por e-mail depois da entrega, com um link que é só daquele pedido."
        }
        breadcrumbs={[{ label: "Avaliações" }]}
      />

      {nenhuma ? (
        <section className="container-x pb-24">
          <div className="glass border-glow mx-auto max-w-xl rounded-3xl p-10 text-center">
            <p className="text-sm leading-relaxed text-silver-400">
              Ainda não há avaliação publicada. As primeiras chegam conforme os
              pedidos vão sendo entregues — e aqui só aparece avaliação de quem
              comprou, então a página começa vazia mesmo.
            </p>
            <Link
              href="/loja"
              className="mt-7 inline-flex rounded-full bg-white px-7 py-3.5 font-semibold text-ink transition-all duration-300 hover:bg-cyan-300 hover:shadow-glow"
            >
              Ver as peças
            </Link>
          </div>
        </section>
      ) : (
        <>
          {daLoja.length > 0 && (
            <section className="container-x pb-20">
              <Reveal>
                <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  Sobre a loja
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-silver-400">
                  Atendimento, prazo, embalagem — a compra inteira, não só a
                  peça.
                </p>
              </Reveal>

              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {daLoja.map((a, i) => (
                  <Reveal key={`${a.nome}-${a.criado_em}`} delay={i * 0.04}>
                    <Cartao a={a} />
                  </Reveal>
                ))}
              </div>
            </section>
          )}

          {dasPecas.length > 0 && (
            <section className="container-x pb-20">
              <Reveal>
                <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  Sobre as peças
                </h2>
                {notaDasPecas && (
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-silver-400">
                    Média de {notaDasPecas.nota.toFixed(1).replace(".", ",")} em{" "}
                    {notaDasPecas.quantas}{" "}
                    {notaDasPecas.quantas === 1 ? "avaliação" : "avaliações"}.
                  </p>
                )}
              </Reveal>

              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {dasPecas.map((a, i) => (
                  <Reveal key={`${a.slug}-${a.nome}-${a.criado_em}`} delay={i * 0.04}>
                    <Cartao a={a} peca={a.slug} />
                  </Reveal>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <section className="container-x pb-28">
        <Reveal className="glass border-glow rounded-3xl p-8 text-center sm:p-10">
          <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
            Comprou e quer avaliar?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-silver-400">
            O convite chega no seu e-mail depois que o pedido é entregue, com um
            link só daquele pedido. Se mandar uma foto da peça junto, você
            recebe {site.premioPorFoto.percentual}% de desconto na próxima
            compra — é pela foto, não pela nota.
          </p>
          <p className="mt-3 text-xs text-muted">
            Não achou o e-mail? Confira a aba Promoções e o spam, ou chame no
            WhatsApp que a gente reenvia.
          </p>
        </Reveal>
      </section>
    </>
  );
}
