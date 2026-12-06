import React, { useEffect, useRef, useState } from "react";
import { SafeImage } from "../ui";
import { useStore } from "../../lib/contextos";
import { ArrowRight, Droplets, Leaf, Package, Recycle } from "../../lib/icones";

/**
 * Scrollytelling "Como o Wayfarer funciona": a foto fica parada enquanto os
 * passos rolam ao lado; cada passo troca a foto e acende a etapa.
 */
const PASSOS = [
  {
    id: "sabonete-cha-verde",
    icone: Leaf,
    etapa: "Sem água",
    titulo: "Um sabonete que viaja seco",
    texto: "O Wayfarer vem em pó. Sem água na fórmula, ele fica mais leve e não tem nada para vazar na mochila.",
  },
  {
    id: "wayfarer-kit",
    icone: Droplets,
    etapa: "Na hora do banho",
    titulo: "Água + pó = espuma",
    texto: "Com as mãos molhadas, use cerca de 1 g, meia colher de chá. Esfregue até formar espuma e aplique no corpo.",
  },
  {
    id: "wayfarer-kit",
    icone: Package,
    etapa: "Na mochila",
    titulo: "15 g que cabem em qualquer bolso",
    texto: "O Kit Viagem vem em sachês, para levar só o que vai usar na trilha, no acampamento ou na viagem.",
  },
  {
    id: "wayfarer-combo",
    icone: Recycle,
    etapa: "Em casa",
    titulo: "Reabasteça com o refil",
    texto: "O refil de 50 g fica em casa. O combo junta o refil e o kit viagem: 65 g para casa e para a estrada.",
  },
];

export function HistoriaWayfarer({ onShop }) {
  const { allProducts } = useStore();
  const [ativo, setAtivo] = useState(0);
  const [progresso, setProgresso] = useState(0);
  const secao = useRef(null);
  const passos = useRef([]);
  const foto = (id) => (allProducts.find((p) => p.id === id) || {}).image;

  // Barra de progresso e passo ativo (o último passo que já passou do meio da tela)
  useEffect(() => {
    let pedido = 0;
    const medir = () => {
      pedido = 0;
      const el = secao.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      setProgresso(Math.max(0, Math.min(1, total > 0 ? -r.top / total : 0)));
      // no celular a foto ocupa o alto da tela, então o texto é lido mais embaixo
      const meio = window.innerHeight * (window.innerWidth < 1024 ? 0.72 : 0.55);
      let n = 0;
      passos.current.forEach((p, i) => { if (p && p.getBoundingClientRect().top < meio) n = i; });
      setAtivo(n);
    };
    const onScroll = () => { if (!pedido) pedido = requestAnimationFrame(medir); };
    medir();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(pedido); };
  }, []);

  return (
    <section id="historia" ref={secao} className="palette-light relative bg-banner text-white" aria-label="Como o Wayfarer funciona">
      <div className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8 lg:pt-28">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-destaque">Como funciona</p>
        <h2 className="mt-3 max-w-2xl font-serif text-4xl leading-tight sm:text-5xl">Do pó à espuma, em quatro passos</h2>
      </div>

      <div className="mx-auto grid max-w-7xl gap-x-16 px-4 pb-24 sm:px-6 lg:grid-cols-2 lg:px-8">
        {/* Foto parada: no celular fica no alto da tela e os textos passam por baixo */}
        <div className="sticky top-[6rem] z-10 -mx-4 bg-banner px-4 pb-4 pt-6 sm:-mx-6 sm:px-6 lg:top-24 lg:mx-0 lg:h-[80vh] lg:self-start lg:px-0 lg:pb-6 lg:pt-6">
          <div className="historia-foto relative h-[30vh] overflow-hidden rounded-[2rem] ring-1 ring-white/15 shadow-2xl shadow-black/40 lg:h-full">
            {PASSOS.map((p, i) => (
              <div key={i} className={`historia-camada absolute inset-0 ${i === ativo ? "is-ativa" : ""}`} aria-hidden={i !== ativo}>
                <SafeImage src={foto(p.id)} alt="" className={`h-full w-full object-cover ${i === 1 ? "object-[30%_60%]" : ""}`} />
              </div>
            ))}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/10" />
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
              <span className="font-serif text-6xl leading-none text-white/90 tabular-nums sm:text-7xl" aria-hidden="true">
                {String(ativo + 1).padStart(2, "0")}
              </span>
              <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold backdrop-blur">{PASSOS[ativo].etapa}</span>
            </div>
            <div className="absolute inset-x-0 top-0 h-1 bg-white/10">
              <div className="h-full bg-destaque transition-[width] duration-150" style={{ width: `${progresso * 100}%` }} />
            </div>
          </div>
        </div>

        {/* Passos que rolam */}
        <ol className="relative lg:py-[18vh]">
          {PASSOS.map((p, i) => {
            const Icone = p.icone;
            return (
              <li
                key={i}
                ref={(el) => (passos.current[i] = el)}
                data-passo={i}
                className={`historia-passo flex min-h-[55vh] flex-col justify-center py-10 lg:min-h-[70vh] ${i === ativo ? "is-ativo" : ""}`}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-destaque ring-1 ring-white/15">
                  <Icone className="h-6 w-6" />
                </span>
                <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-white/60">
                  {String(i + 1).padStart(2, "0")} · {p.etapa}
                </p>
                <h3 className="mt-2 font-serif text-3xl leading-tight sm:text-4xl">{p.titulo}</h3>
                <p className="mt-4 max-w-md text-base leading-relaxed text-white/75 sm:text-lg">{p.texto}</p>
                {i === PASSOS.length - 1 && (
                  <button
                    onClick={onShop}
                    className="mt-8 inline-flex w-fit items-center gap-2 rounded-full bg-destaque px-7 py-3.5 text-sm font-bold text-destaque-fg transition hover:-translate-y-0.5"
                  >
                    Ver os produtos <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
