/* ============================================================================
 * EFEITOS VISUAIS DA LOJA
 * Rolagem suave, títulos revelados por máscara, foto do topo com parallax e
 * transição entre páginas (View Transitions). Tudo desliga sozinho quando o
 * visitante pede "reduzir movimento" ou quando o painel desliga as animações.
 * ========================================================================== */
import { useEffect } from "react";
import { flushSync } from "react-dom";

/** As animações estão permitidas agora? */
export const podeAnimar = () => {
  if (typeof window === "undefined") return false;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return !document.documentElement.classList.contains("sem-animacao");
};

/** Algum elemento entre o alvo e a página rola sozinho (carrinho, modal, chat)? */
const temRolagemPropria = (el, dy) => {
  for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
    const s = getComputedStyle(n);
    if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 1) {
      if ((dy < 0 && n.scrollTop > 0) || (dy > 0 && n.scrollTop + n.clientHeight < n.scrollHeight - 1)) return true;
    }
    if (s.position === "fixed") return true; // painéis fixos (carrinho, chat) ficam com a rolagem normal
  }
  return false;
};

/**
 * Rolagem suave com inércia na roda do mouse (só no computador).
 * No celular e no touchpad com gesto de toque a rolagem nativa já é suave.
 */
export function useRolagemSuave() {
  useEffect(() => {
    if (!window.matchMedia || !window.matchMedia("(pointer: fine)").matches) return;
    let alvo = window.scrollY;
    let atual = window.scrollY;
    let rodando = false;
    let nosso = false;
    const max = () => document.documentElement.scrollHeight - window.innerHeight;

    const passo = () => {
      atual += (alvo - atual) * 0.12;
      if (Math.abs(alvo - atual) < 0.5) atual = alvo;
      nosso = true;
      window.scrollTo({ top: atual, behavior: "instant" });
      if (atual !== alvo) requestAnimationFrame(passo);
      else rodando = false;
    };

    const onWheel = (e) => {
      if (!podeAnimar() || e.ctrlKey || e.defaultPrevented) return;
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
      if (Math.abs(e.deltaX) > Math.abs(dy) || temRolagemPropria(e.target, dy)) return;
      if (document.body.style.overflow === "hidden") return; // modal aberto trava a página
      e.preventDefault();
      if (!rodando) { alvo = atual = window.scrollY; }
      alvo = Math.max(0, Math.min(max(), alvo + dy));
      if (!rodando) { rodando = true; requestAnimationFrame(passo); }
    };
    // Rolagem feita por teclado, links ou pela barra: acompanha sem brigar
    const onScroll = () => {
      if (nosso) { nosso = false; return; }
      if (!rodando) alvo = atual = window.scrollY;
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
}

/**
 * Títulos das seções aparecem "subindo" de trás de uma máscara quando entram na tela.
 * Pega todo h2 dentro de <main>; sem JavaScript o texto fica visível normalmente.
 */
export function useTituloMascara() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const root = document.documentElement;
    root.classList.add("mascara-on");
    // O título recortado não "conta" como visível para o navegador, então
    // quem é observado é o bloco em volta dele.
    const titulos = new Map();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        (titulos.get(e.target) || []).forEach((h) => h.classList.add("mascara-in"));
        titulos.delete(e.target);
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0 });
    const scan = () => document.querySelectorAll("main h2:not([data-mascara])").forEach((el) => {
      el.setAttribute("data-mascara", "");
      const pai = el.parentElement || el;
      titulos.set(pai, [...(titulos.get(pai) || []), el]);
      io.observe(pai);
    });
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.getElementById("root"), { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); root.classList.remove("mascara-on"); };
  }, []);
}

/** Parallax: elementos com data-parallax="0.15" andam mais devagar que a página */
export function useParallax() {
  useEffect(() => {
    let pedido = 0;
    const aplicar = () => {
      pedido = 0;
      // no celular o parallax fica desligado (rolagem mais leve)
      const ok = podeAnimar() && !window.matchMedia("(max-width: 767px), (hover: none) and (pointer: coarse)").matches;
      document.querySelectorAll("[data-parallax]").forEach((el) => {
        const f = parseFloat(el.getAttribute("data-parallax")) || 0.1;
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
        const lim = parseFloat(el.getAttribute("data-parallax-max")) || 160;
        const y = ok ? Math.min(lim, window.scrollY * f) : 0;
        el.style.setProperty("--parallax", `${y.toFixed(1)}px`);
      });
    };
    const onScroll = () => { if (!pedido) pedido = requestAnimationFrame(aplicar); };
    aplicar();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(pedido); };
  }, []);
}

/**
 * Troca de página com View Transition (fade + foto do produto "voando" do card
 * para a página). Navegadores sem suporte trocam direto, sem animação.
 */
export const comTransicao = (atualizar) => {
  if (!document.startViewTransition || !podeAnimar()) { atualizar(); return; }
  const t = document.startViewTransition(() => flushSync(atualizar));
  t.finished.finally(() => {
    document.querySelectorAll("[data-vt-img]").forEach((el) => { el.style.viewTransitionName = ""; });
  });
};

/** Marca a foto do card clicado para ela virar a foto da página do produto */
export const marcarFotoDoCard = (id) => {
  document.querySelectorAll("[data-vt-img]").forEach((el) => { el.style.viewTransitionName = ""; });
  const el = document.querySelector(`[data-vt-img="${CSS.escape(id)}"]`);
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (r.bottom > 0 && r.top < window.innerHeight) el.style.viewTransitionName = "produto-foto";
};

/** Último toque/clique na tela: é de onde a foto sai voando */
let ultimoToque = null;
if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", (e) => { ultimoToque = { x: e.clientX, y: e.clientY, t: Date.now() }; }, { capture: true, passive: true });
}

/**
 * Ao adicionar um produto: a foto sai do ponto tocado e voa até a sacola.
 * No Android o celular dá uma vibradinha. É curta (menos de 1 s), então roda
 * mesmo com as animações de fundo desligadas.
 */
export const voarParaSacola = (src) => {
  try { if (navigator.vibrate) navigator.vibrate(15); } catch { /* sem vibração */ }
  if (!src || !document.body.animate) return;
  const alvo = document.querySelector('header button[aria-label^="Abrir carrinho"]');
  if (!alvo) return;
  const rb = alvo.getBoundingClientRect();
  if (rb.width === 0 || rb.bottom < 0 || rb.top > window.innerHeight) return;
  let cx, cy;
  if (ultimoToque && Date.now() - ultimoToque.t < 2000) { cx = ultimoToque.x; cy = ultimoToque.y; }
  else if (document.activeElement && document.activeElement !== document.body) {
    const ra = document.activeElement.getBoundingClientRect(); cx = ra.left + ra.width / 2; cy = ra.top + ra.height / 2;
  } else { cx = window.innerWidth / 2; cy = window.innerHeight / 2; }
  const T = 72;
  const x0 = cx - T / 2, y0 = cy - T / 2;
  const x1 = rb.left + rb.width / 2 - T / 2, y1 = rb.top + rb.height / 2 - T / 2;
  const img = document.createElement("img");
  img.src = src;
  img.alt = "";
  img.setAttribute("aria-hidden", "true");
  Object.assign(img.style, {
    position: "fixed", left: "0", top: "0", width: T + "px", height: T + "px", objectFit: "cover",
    borderRadius: "999px", zIndex: "9999", pointerEvents: "none", boxShadow: "0 14px 34px rgba(0,0,0,.3)",
    border: "3px solid #fff", background: "#fff", transform: `translate(${x0}px, ${y0}px)`,
  });
  document.body.appendChild(img);
  const meioY = Math.max(10, Math.min(y0, y1) - 90);
  const anim = img.animate([
    { transform: `translate(${x0}px, ${y0}px) scale(.4)`, opacity: 0 },
    { transform: `translate(${x0}px, ${y0 - 14}px) scale(1.05)`, opacity: 1, offset: 0.15 },
    { transform: `translate(${(x0 + x1) / 2}px, ${meioY}px) scale(.8)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${x1}px, ${y1}px) scale(.22)`, opacity: 0.6 },
  ], { duration: 900, easing: "cubic-bezier(.45,.05,.35,1)", fill: "forwards" });
  const fim = () => {
    img.remove();
    alvo.animate([{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 380, easing: "ease-out" });
  };
  anim.onfinish = fim;
  anim.oncancel = () => img.remove();
};
