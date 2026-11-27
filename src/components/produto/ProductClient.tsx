"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Product } from "@/data/products";
import { resolvePrice } from "@/data/products";
import { rotuloDoPix } from "@/lib/pagamento";
import { brl, cx } from "@/lib/format";
import { useCart, buildKey } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { site, whatsappLink } from "@/lib/site";
import { menorPiso, regioesDoMenorPiso } from "@/lib/frete";
import ProductImage from "@/components/ProductImage";
import AvisaQuandoVoltar from "@/components/produto/AvisaQuandoVoltar";
import Stars from "@/components/Stars";

const tabs = [
  { id: "descricao", label: "Descrição" },
  { id: "especificacoes", label: "Especificações" },
  { id: "entrega", label: "Produção e envio" },
] as const;

export default function ProductClient({ product }: { product: Product }) {
  const { add, openCart } = useCart();
  const toast = useToast();

  // Primeira opção de cada variação já vem selecionada.
  const [selected, setSelected] = useState<Record<string, string>>(() =>
    Object.fromEntries(product.options.map((o) => [o.name, o.values[0].label])),
  );
  const [quantity, setQuantity] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("descricao");

  const unitPrice = useMemo(
    () => resolvePrice(product, selected),
    [product, selected],
  );

  // Mesma conta do carrinho e do banco: a faixa é uma proporção sobre o preço
  // base da peça, para o desconto por volume continuar valendo no tamanho
  // maior. A referência precisa ser o preço base — usar a primeira faixa
  // fazia esta tela mostrar um valor e a cobrança sair com outro.
  const unitComFaixa = useMemo(() => {
    const faixas = product.faixas;
    const base = product.price > 0 ? product.price : faixas?.[0]?.preco;
    if (!faixas || faixas.length < 2 || !base) return unitPrice;
    const ativa = [...faixas]
      .filter((f) => f.qtd > 1)
      .sort((a, b) => b.qtd - a.qtd)
      .find((f) => quantity >= f.qtd);
    return ativa ? +(unitPrice * (ativa.preco / base)).toFixed(2) : unitPrice;
  }, [product.faixas, product.price, unitPrice, quantity]);

  // A tabela "leve mais, pague menos" mostrada ao cliente.
  //
  // A linha de uma unidade vem do preço publicado, não da faixa: elas podem
  // discordar (a faixa era arredondada na publicação), e a tabela dizendo
  // 89,90 enquanto a peça custa 89,00 é exatamente o tipo de detalhe que
  // destrói a confiança na hora de pagar.
  const faixasVisiveis = useMemo(() => {
    const outras = (product.faixas ?? []).filter((f) => f.qtd > 1);
    if (!outras.length) return [];

    // Cada linha já no preço do tamanho escolhido, e não na escala do preço
    // base. Antes a primeira linha falava de um tamanho e as outras de outro:
    // quem escolhesse "20 cm" via o valor certo em cima e o errado embaixo.
    const base = product.price > 0 ? product.price : outras[0].preco;
    return [
      { qtd: 1, preco: unitPrice },
      ...outras.map((f) => ({
        qtd: f.qtd,
        preco: +(unitPrice * (f.preco / base)).toFixed(2),
      })),
    ];
  }, [product.faixas, product.price, unitPrice]);

  const discount = product.compareAtPrice
    ? Math.round((1 - product.price / product.compareAtPrice) * 100)
    : 0;

  const outOfStock = product.stock <= 0;

  const addToCart = () => {
    add({
      key: buildKey(product.id, selected),
      productId: product.id,
      slug: product.slug,
      name: product.name,
      unitPrice,
      quantity,
      options: selected,
      image: product.images[0],
      faixas: product.faixas,
      precoBase: product.price,
      // O tamanho escolhido pesa o que ele pesa: um vaso G não vai no frete
      // do P. Sem tamanho, vale o peso da peça.
      pesoGramas:
        product.pesoPorTamanho?.[selected["Tamanho"] ?? ""] ?? product.pesoGramas,
    });
    toast({
      title: "Adicionado ao carrinho",
      description: `${quantity}× ${product.name}`,
    });
    openCart();
  };

  // A medida segue o tamanho escolhido: quem clica em "G" quer ler a altura
  // do G, não a do P. Sem tamanho escolhido, vale a do tamanho base.
  const especificacoes = useMemo(() => {
    const doTamanho = product.dimensaoPorTamanho?.[selected["Tamanho"] ?? ""];
    if (!doTamanho) return product.specs;
    const outras = product.specs.filter((s) => s.label !== "Dimensões");
    return [{ label: "Dimensões", value: doTamanho }, ...outras];
  }, [product.specs, product.dimensaoPorTamanho, selected]);

  // Miniaturas: usa as fotos reais quando existirem, senão gera 4 variações.
  const gallery = product.images.length > 0 ? product.images : [0, 1, 2, 3];

  return (
    <>
      <div className="container-x grid gap-10 pb-16 lg:grid-cols-2 lg:gap-16">
        {/* Galeria */}
        <div className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start">
          <div className="glass border-glow group relative aspect-square overflow-hidden rounded-3xl">
            <ProductImage
              src={product.images[imageIndex]}
              alt={product.name}
              seed={`${product.slug}-${imageIndex}`}
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              respiro="p-8"
            />

            <div className="absolute left-4 top-4 flex flex-col gap-2">
              {discount > 0 && (
                <span className="rounded-full bg-cyan-400 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-ink">
                  -{discount}%
                </span>
              )}
              {product.isNew && (
                <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-ink">
                  Novo
                </span>
              )}
            </div>

            <span className="absolute bottom-4 right-4 rounded-full bg-ink/70 px-3 py-1.5 text-[10px] uppercase tracking-wider text-silver-200 backdrop-blur">
              Imagem ilustrativa
            </span>
          </div>

          {/* Miniaturas. Some quando a peça tem uma foto só: uma miniatura
              solitária embaixo da foto grande não serve para nada. */}
          <div
            className={cx(
              "mt-4 grid grid-cols-4 gap-3",
              product.images.length === 1 && "hidden",
            )}
          >
            {gallery.map((_, i) => (
              <button
                key={i}
                onClick={() => setImageIndex(i)}
                aria-label={`Ver imagem ${i + 1}`}
                aria-current={i === imageIndex}
                className={cx(
                  "relative aspect-square overflow-hidden rounded-xl border transition-all duration-300",
                  i === imageIndex
                    ? "border-cyan-400 shadow-glow"
                    : "border-white/10 opacity-60 hover:opacity-100",
                )}
              >
                <ProductImage
                  src={product.images[i]}
                  alt=""
                  seed={`${product.slug}-${i}`}
                  sizes="120px"
                  respiro="p-1"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Informações */}
        <div>
          <div className="flex flex-wrap items-center gap-3">
            {typeof product.rating === "number" && (
              <>
                {/* Nota e contagem levam para as avaliações. Quem olha esse
                    número quer ler o que escreveram — e antes precisava
                    caçar rolando a página até o fim. */}
                <a
                  href="#avaliacoes"
                  className="flex items-center gap-2.5 transition-opacity hover:opacity-80"
                >
                  <Stars rating={product.rating} size={14} />
                  {typeof product.reviews === "number" && (
                    <span className="text-xs text-silver-400 underline decoration-white/25 underline-offset-2">
                      {product.reviews}{" "}
                      {product.reviews === 1 ? "avaliação" : "avaliações"}
                    </span>
                  )}
                </a>
              </>
            )}
            {product.bestSeller && (
              <span className="rounded-full border border-cyan-400/30 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cyan-400">
                Mais vendido
              </span>
            )}
          </div>

          <h1 className="mt-4 font-display text-4xl font-bold leading-tight text-white lg:text-5xl">
            {product.name}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-silver-400">
            {product.shortDescription}
          </p>

          {/* Preço */}
          {product.sobConsulta ? (
            <div className="mt-8">
              <p className="font-display text-3xl font-bold text-white">
                Sob consulta
              </p>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-silver-400">
                Esta peça é orçada caso a caso — tamanho, acabamento e
                quantidade mudam bastante o valor. Manda os detalhes que a
                gente responde em até 24 horas úteis.
              </p>
              <Link
                href="/orcamento"
                className="mt-6 inline-flex items-center gap-2.5 rounded-full bg-white px-8 py-4 font-semibold text-ink transition-all duration-400 hover:bg-cyan-300 hover:shadow-glow"
              >
                Pedir orçamento
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
            </div>
          ) : (
            <>
          <div className="mt-8 flex flex-wrap items-end gap-3">
            {product.compareAtPrice && (
              <span className="text-lg text-muted line-through tabular-nums">
                {brl(product.compareAtPrice)}
              </span>
            )}
            <span className="font-display text-4xl font-bold text-white tabular-nums">
              {brl(unitPrice)}
            </span>
            {unitPrice !== product.price && (
              <span className="pb-1.5 text-xs text-cyan-400">
                com as opções escolhidas
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm text-silver-400">
            ou <strong className="text-white">12x de {brl(unitPrice / 12)}</strong>{" "}
            sem juros · <span className="text-cyan-400">{rotuloDoPix}</span>
          </p>

          {/* Opções */}
          <div className="mt-9 space-y-7">
            {product.options.map((option) => (
              <fieldset key={option.name}>
                <legend className="font-display text-xs font-bold uppercase tracking-[0.2em] text-white">
                  {option.name}
                  <span className="ml-2 font-sans text-[11px] font-normal normal-case tracking-normal text-silver-400">
                    {selected[option.name]}
                  </span>
                </legend>

                <div className="mt-3 flex flex-wrap gap-2.5">
                  {option.values.map((value) => {
                    const active = selected[option.name] === value.label;
                    return (
                      <button
                        key={value.label}
                        onClick={() =>
                          setSelected((prev) => ({
                            ...prev,
                            [option.name]: value.label,
                          }))
                        }
                        aria-pressed={active}
                        className={cx(
                          "flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm transition-all duration-300",
                          active
                            ? "border-cyan-400 bg-cyan-400/10 text-white"
                            : "border-white/12 text-silver-400 hover:border-white/25 hover:text-white",
                        )}
                      >
                        {value.hex && (
                          <span
                            className="h-4 w-4 shrink-0 rounded-full border border-white/25"
                            style={{ background: value.hex }}
                            aria-hidden
                          />
                        )}
                        {value.label}
                        {!!value.priceDelta && value.priceDelta > 0 && (
                          <span className="text-[11px] text-cyan-400">
                            +{brl(value.priceDelta)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          {/* Desconto por quantidade */}
          {faixasVisiveis.length > 1 && (
            <div className="glass mt-8 rounded-2xl p-5">
              <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-white">
                Leve mais, pague menos
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {faixasVisiveis.map((faixa, i) => {
                  const proxima = faixasVisiveis[i + 1];
                  const ativa =
                    quantity >= faixa.qtd && (!proxima || quantity < proxima.qtd);
                  return (
                    <li
                      key={faixa.qtd}
                      className={cx(
                        "rounded-xl border px-3.5 py-2 text-center transition-colors duration-300",
                        ativa
                          ? "border-cyan-400 bg-cyan-400/10"
                          : "border-white/10",
                      )}
                    >
                      <span className="block text-[10px] uppercase tracking-wider text-silver-400">
                        {faixa.qtd === 1 ? "1 unidade" : `${faixa.qtd} ou mais`}
                      </span>
                      <span
                        className={cx(
                          "block font-display text-sm font-bold tabular-nums",
                          ativa ? "text-cyan-300" : "text-white",
                        )}
                      >
                        {brl(faixa.preco)}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-[11px] text-muted">
                O desconto entra sozinho no carrinho conforme você aumenta a
                quantidade.
              </p>
            </div>
          )}

          {/* Quantidade + comprar */}
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <div className="flex items-center justify-between rounded-full border border-white/12 px-2 sm:justify-start">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Diminuir quantidade"
                className="flex h-11 w-11 items-center justify-center rounded-full text-silver-200 transition-colors hover:bg-white/8"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M5 12h14" />
                </svg>
              </button>
              <span className="w-10 text-center font-display font-bold text-white tabular-nums">
                {quantity}
              </span>
              <button
                onClick={() =>
                  setQuantity((q) => Math.min(product.stock || 99, q + 1))
                }
                aria-label="Aumentar quantidade"
                className="flex h-11 w-11 items-center justify-center rounded-full text-silver-200 transition-colors hover:bg-white/8"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
            </div>

            <button
              onClick={addToCart}
              disabled={outOfStock}
              className={cx(
                "group flex flex-1 items-center justify-center gap-2.5 rounded-full px-8 py-4 font-semibold transition-all duration-400",
                outOfStock
                  ? "cursor-not-allowed bg-white/8 text-muted"
                  : "bg-white text-ink hover:bg-cyan-300 hover:shadow-glow",
              )}
            >
              {outOfStock ? (
                "Esgotado"
              ) : (
                <>
                  Adicionar ao carrinho
                  <span className="tabular-nums">
                    · {brl(unitComFaixa * quantity)}
                  </span>
                </>
              )}
            </button>
          </div>
            </>
          )}

          {outOfStock && !product.sobConsulta && (
            <AvisaQuandoVoltar slug={product.slug} nome={product.name} />
          )}

          <a
            href={whatsappLink(
              outOfStock && !product.sobConsulta
                ? `Olá! O produto "${product.name}" está esgotado no site. Consegue produzir um para mim?`
                : `Olá! Tenho interesse no produto "${product.name}". Pode me ajudar?`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex items-center justify-center gap-2 rounded-full border border-white/12 py-3.5 text-sm font-medium text-silver-200 transition-colors hover:border-cyan-400/40 hover:text-cyan-300"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2z" />
            </svg>
            Tirar dúvida sobre esta peça
          </a>

          {/* Garantias */}
          <ul className="mt-8 grid gap-3 border-t border-white/8 pt-8 sm:grid-cols-2">
            {[
              {
                title: site.prazo.mostrarDias
                  ? `Pronta em ${product.leadTimeDays} dias úteis`
                  : site.prazo.curto,
                body: "A produção começa depois da confirmação do pagamento",
                icon: <path d="M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />,
              },
              {
                title: `Frete grátis a partir de ${brl(menorPiso())}`,
                body: `No ${regioesDoMenorPiso().join(" e ")} · enviamos para todo o Brasil`,
                icon: (
                  <>
                    <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" />
                    <circle cx="7" cy="18" r="1.6" />
                    <circle cx="17" cy="18" r="1.6" />
                  </>
                ),
              },
              {
                title: "Trocamos se quebrar no envio",
                body: "É só mandar a foto em até 7 dias",
                icon: (
                  <>
                    <path d="M12 3 5 6v6c0 4.2 2.9 7.9 7 9 4.1-1.1 7-4.8 7-9V6z" />
                    <path d="m9 12 2 2 4-4" />
                  </>
                ),
              },
              {
                title: "Quer diferente?",
                body: "Personalizamos cor, tamanho e gravação",
                icon: (
                  <>
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
                  </>
                ),
              },
            ].map((item) => (
              <li key={item.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/4 text-cyan-400">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    {item.icon}
                  </svg>
                </span>
                <span>
                  <span className="block text-sm font-semibold text-white">
                    {item.title}
                  </span>
                  <span className="block text-xs text-silver-400">{item.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Abas */}
      <div className="container-x pb-20">
        <div className="glass border-glow overflow-hidden rounded-3xl">
          <div
            role="tablist"
            aria-label="Detalhes do produto"
            className="flex overflow-x-auto border-b border-white/8"
          >
            {tabs.map((item) => (
              <button
                key={item.id}
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={cx(
                  "relative shrink-0 px-6 py-4 font-display text-sm font-semibold transition-colors duration-300",
                  tab === item.id
                    ? "text-white"
                    : "text-silver-400 hover:text-white",
                )}
              >
                {item.label}
                <span
                  className={cx(
                    "absolute inset-x-4 bottom-0 h-0.5 origin-left bg-cyan-400 transition-transform duration-400 ease-[cubic-bezier(0.16,1,0.3,1)]",
                    tab === item.id ? "scale-x-100" : "scale-x-0",
                  )}
                />
              </button>
            ))}
          </div>

          <div className="p-7 sm:p-10">
            {tab === "descricao" && (
              <div className="max-w-2xl">
                <p className="text-base leading-relaxed text-silver-200">
                  {product.description}
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {product.tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/loja?q=${encodeURIComponent(tag)}`}
                      className="rounded-full border border-white/10 px-3 py-1 text-xs text-silver-400 transition-colors hover:border-cyan-400/40 hover:text-cyan-300"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {tab === "especificacoes" && (
              <dl className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
                {especificacoes.map((spec) => (
                  <div
                    key={spec.label}
                    className="flex items-center justify-between border-b border-white/6 pb-3"
                  >
                    <dt className="text-sm text-silver-400">{spec.label}</dt>
                    <dd className="font-display text-sm font-semibold text-white">
                      {spec.value}
                    </dd>
                  </div>
                ))}
                <div className="flex items-center justify-between border-b border-white/6 pb-3">
                  <dt className="text-sm text-silver-400">Código</dt>
                  <dd className="font-display text-sm font-semibold text-white">
                    {product.id.toUpperCase()}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-b border-white/6 pb-3">
                  <dt className="text-sm text-silver-400">Estoque</dt>
                  <dd className="font-display text-sm font-semibold text-white">
                    {product.stock > 99 ? "Sob demanda" : `${product.stock} un`}
                  </dd>
                </div>
              </dl>
            )}

            {tab === "entrega" && (
              <div className="grid max-w-3xl gap-6 sm:grid-cols-2">
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    Produção
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-silver-400">
                    {site.prazo.mostrarDias
                      ? `Esta peça leva ${product.leadTimeDays} dias úteis para ficar pronta, contados da confirmação do pagamento.`
                      : site.prazo.longo}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-silver-400">
                    {site.prazo.urgencia}
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    Envio
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-silver-400">
                    Enviamos por Correios e transportadora para todo o Brasil,
                    sempre com código de rastreio. Acima de R$ 299 o frete é por
                    nossa conta.
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    Cuidados
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-silver-400">
                    Evite deixar a peça dentro do carro fechado no sol. Para
                    limpar, pano úmido e sabão neutro — nada de solvente.
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    Devolução e troca
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-silver-400">
                    Chegou danificada? Manda a foto que a gente reimprime e
                    reenvia sem custo. Mudou de ideia em até 7 dias? Devolvemos
                    tudo. Quer trocar por outra peça, sem haver defeito? Também
                    dá — nesse caso o frete fica com você.
                  </p>
                  {/* O link vive aqui porque é aqui que a dúvida aparece:
                      "e se não servir?" é pensado olhando a peça, não depois. */}
                  <p className="mt-2 text-sm leading-relaxed text-silver-400">
                    <Link
                      href="/trocas"
                      className="text-cyan-400 underline-offset-2 hover:underline"
                    >
                      Ler a política de devolução
                    </Link>
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
