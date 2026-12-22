import { useEffect } from "react";

interface CinematicEngineProps {
  /** Current router pathname so scroll-reveal observers refresh cleanly on every navigation. */
  pathname: string;
}

const CARD_SELECTOR = ".trishul-spotlight-card";
const REVEAL_SELECTOR = "[data-reveal]";

export function CinematicEngine({ pathname }: CinematicEngineProps) {
  // Bidirectional Scroll Reveal & Accessibility (prefers-reduced-motion) Controller
  // Cursor/pointer listeners & spotlight CSS variables removed per client direction.
  useEffect(() => {
    if (typeof window === "undefined") return;

    const root = document.documentElement;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const isHydratedNode = (el: Element) =>
      Object.keys(el).some((k) => k.startsWith("__reactProps") || k.startsWith("__reactFiber"));

    const isCompactViewport = () =>
      window.innerWidth < 1024 || window.matchMedia("(hover: none), (pointer: coarse)").matches;

    const io =
      !motionQuery.matches && typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const viewH = window.innerHeight || 800;
              for (const entry of entries) {
                const el = entry.target as HTMLElement;
                if (!isHydratedNode(el)) continue;
                if (entry.isIntersecting) {
                  el.setAttribute("data-revealed", "true");
                } else if (
                  entry.boundingClientRect.top > viewH * 1.15 ||
                  entry.boundingClientRect.bottom < -viewH * 0.15
                ) {
                  el.removeAttribute("data-revealed");
                }
              }
            },
            {
              threshold: isCompactViewport() ? 0.02 : 0.05,
              rootMargin: isCompactViewport() ? "0px 0px -24px 0px" : "0px 0px -48px 0px",
            }
          )
        : null;

    // On phones & tablets, illuminate cards smoothly as they pass through the active reading zone
    const centerCardIo =
      !motionQuery.matches && typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const compact = isCompactViewport();
              for (const entry of entries) {
                const el = entry.target as HTMLElement;
                if (!isHydratedNode(el)) continue;
                if (compact && entry.isIntersecting) {
                  el.setAttribute("data-touch-active", "true");
                } else {
                  el.removeAttribute("data-touch-active");
                }
              }
            },
            { threshold: 0.25, rootMargin: "-14% 0px -14% 0px" }
          )
        : null;

    if (!io) {
      root.classList.remove("trishul-io-ready");
      document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((el) => {
        if (isHydratedNode(el)) {
          el.setAttribute("data-revealed", "true");
        }
      });
      return;
    }

    root.classList.add("trishul-io-ready");
    const observedReveal = new WeakSet<HTMLElement>();
    const observedCards = new WeakSet<HTMLElement>();

    const observeNode = (el: HTMLElement, allowImmediate = true) => {
      if (!isHydratedNode(el)) return;
      if (allowImmediate) {
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        const bottomInset = isCompactViewport() ? 16 : 40;
        const atPageEnd =
          window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
        if ((rect.top < vh - bottomInset || (atPageEnd && rect.top < vh)) && rect.bottom > -20) {
          el.setAttribute("data-revealed", "true");
        }
      }
      if (!observedReveal.has(el)) {
        observedReveal.add(el);
        io.observe(el);
      }
    };

    const observeCard = (card: HTMLElement) => {
      if (!centerCardIo || !isHydratedNode(card)) return;
      if (!observedCards.has(card)) {
        observedCards.add(card);
        centerCardIo.observe(card);
      }
    };

    const SKIP_AUTO_REVEAL_CONTAINER =
      "header, nav[aria-label='Mobile'], nav[aria-label='Breadcrumb'], [role='menu'], [role='dialog'], [aria-modal='true'], [role='alert'], [role='status'], .trishul-flip-back, .transform-copy, .transform-media, [data-raw-visual], .route-hero, .trishul-hero-sheen, .trishul-hero-stagger, button, svg, [aria-hidden='true'], .sr-only, input, textarea, select, option, [data-no-reveal]";

    const isInsideNestedTextReveal = (el: HTMLElement) =>
      Boolean(el.closest("[data-reveal]:not([data-reveal='section']):not([data-reveal='card'])"));

    const promoteAutoReveals = () => {
      // 1. Auto-promote unannotated .surface-panel cards outside tables/forms/dialogs/heroes
      document.querySelectorAll<HTMLElement>("main .surface-panel").forEach((panel) => {
        if (!isHydratedNode(panel)) return;
        if (
          panel.closest(
            "header, nav, [role='dialog'], [aria-modal='true'], [data-flip-card], .route-hero, .trishul-hero-sheen, .subcomponent-story"
          )
        ) {
          return;
        }
        panel.classList.add("trishul-spotlight-card");
        if (
          !panel.hasAttribute("data-reveal") &&
          !panel.querySelector("table") &&
          !panel.querySelector("form")
        ) {
          panel.setAttribute("data-reveal", "card");
        }
      });

      // 2. Auto-promote ALL headings, labels, descriptions, lists, table rows & independent card text across <main> & <footer>
      document.querySelectorAll<HTMLElement>("main, footer").forEach((rootEl) => {
        // Eyebrows, definition terms & captions -> directional label slide
        rootEl.querySelectorAll<HTMLElement>(".eyebrow, dl dt, caption").forEach((el) => {
          if (!isHydratedNode(el)) return;
          if (el.hasAttribute("data-reveal")) return;
          if (isInsideNestedTextReveal(el)) return;
          if (el.closest(SKIP_AUTO_REVEAL_CONTAINER)) return;
          if (!el.textContent?.trim()) return;
          const inCard = Boolean(el.closest(".trishul-spotlight-card, [data-reveal='card']"));
          el.setAttribute("data-reveal", "label");
          if (inCard && !el.style.getPropertyValue("--reveal-delay")) {
            el.style.setProperty("--reveal-delay", "45ms");
          }
        });

        // All H1..H6 headings (including inside cards, Portal, Admin, forms) -> rise + subtle scale + glow
        rootEl.querySelectorAll<HTMLElement>("h1, h2, h3, h4, h5, h6").forEach((el) => {
          if (!isHydratedNode(el)) return;
          if (el.hasAttribute("data-reveal")) return;
          if (isInsideNestedTextReveal(el)) return;
          if (el.closest(SKIP_AUTO_REVEAL_CONTAINER)) return;
          if (!el.textContent?.trim()) return;
          const inCard = Boolean(el.closest(".trishul-spotlight-card, [data-reveal='card']"));
          el.setAttribute("data-reveal", "heading");
          el.classList.add("trishul-text-glow");
          if (!el.style.getPropertyValue("--reveal-delay")) {
            el.style.setProperty("--reveal-delay", inCard ? "85ms" : "45ms");
          }
        });

        // All paragraphs, descriptions, figcaptions & definition details (with sibling stagger)
        const textSiblings = new WeakMap<Element, number>();
        rootEl
          .querySelectorAll<HTMLElement>("p:not(.eyebrow), dd, figcaption")
          .forEach((el) => {
            if (!isHydratedNode(el)) return;
            if (el.hasAttribute("data-reveal")) return;
            if (isInsideNestedTextReveal(el)) return;
            if (el.closest(SKIP_AUTO_REVEAL_CONTAINER)) return;
            if (
              el.closest("form") &&
              el.matches(".text-destructive, .text-red-400, .text-emerald-400, .text-amber-400")
            ) {
              return;
            }
            if (!el.textContent?.trim()) return;
            const inCard = Boolean(el.closest(".trishul-spotlight-card, [data-reveal='card']"));
            const parent = el.parentElement ?? rootEl;
            const idx = textSiblings.get(parent) ?? 0;
            textSiblings.set(parent, idx + 1);
            el.setAttribute("data-reveal", "text");
            if (!el.style.getPropertyValue("--reveal-delay")) {
              const baseDelay = inCard ? 130 : 95;
              const delay = Math.min(baseDelay + idx * 45, 250);
              el.style.setProperty("--reveal-delay", `${delay}ms`);
            }
          });

        // Lists (UL / OL items) & Card Spec/Tag footers -> staggered sequential appearance
        const listSiblings = new WeakMap<Element, number>();
        rootEl
          .querySelectorAll<HTMLElement>("ul > li, ol > li, .card-arrow")
          .forEach((el) => {
            if (!isHydratedNode(el)) return;
            if (el.hasAttribute("data-reveal")) return;
            if (isInsideNestedTextReveal(el)) return;
            if (el.closest(SKIP_AUTO_REVEAL_CONTAINER)) return;
            if (el.querySelector("input, select, textarea")) return;
            if (!el.textContent?.trim()) return;
            const parent = el.parentElement ?? rootEl;
            const idx = listSiblings.get(parent) ?? 0;
            listSiblings.set(parent, idx + 1);
            el.setAttribute("data-reveal", el.classList.contains("card-arrow") ? "text" : "text");
            if (!el.style.getPropertyValue("--reveal-delay")) {
              const base = el.classList.contains("card-arrow") ? 180 : 60;
              const delay = Math.min(base + idx * 35, 235);
              el.style.setProperty("--reveal-delay", `${delay}ms`);
            }
          });

        // Dynamic & specification table rows -> subtle crisp cascade
        const rowCounts = new WeakMap<Element, number>();
        rootEl.querySelectorAll<HTMLElement>("table tbody tr").forEach((tr) => {
          if (!isHydratedNode(tr)) return;
          if (tr.hasAttribute("data-reveal")) return;
          if (tr.closest(SKIP_AUTO_REVEAL_CONTAINER)) return;
          const tbody = tr.parentElement ?? rootEl;
          const idx = rowCounts.get(tbody) ?? 0;
          rowCounts.set(tbody, idx + 1);
          tr.setAttribute("data-reveal", "row");
          if (!tr.style.getPropertyValue("--reveal-delay")) {
            tr.style.setProperty("--reveal-delay", `${Math.min(idx * 28, 175)}ms`);
          }
        });
      });
    };

    let retriesLeft = 24;
    let pollTimer: number | null = null;
    let scrollRevealRaf = 0;

    const scanAll = (allowImmediate = true) => {
      promoteAutoReveals();
      let hasPendingHydration = false;
      document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((el) => {
        if (!isHydratedNode(el)) {
          hasPendingHydration = true;
          return;
        }
        observeNode(el, allowImmediate);
      });
      document.querySelectorAll<HTMLElement>(CARD_SELECTOR).forEach((card) => {
        if (!isHydratedNode(card)) {
          hasPendingHydration = true;
          return;
        }
        observeCard(card);
      });

      document.querySelectorAll<HTMLElement>("main section, main h1, main h2, footer").forEach((el) => {
        if (!isHydratedNode(el)) hasPendingHydration = true;
      });
      if (hasPendingHydration && retriesLeft > 0) {
        retriesLeft -= 1;
        if (pollTimer !== null) window.clearTimeout(pollTimer);
        pollTimer = window.setTimeout(() => scanAll(true), 120);
      }
    };

    // Observe first without immediate stamping so initial paint settles at hidden baseline,
    // then reveal in-view elements smoothly on the following frame.
    scanAll(false);
    let rafReveal2 = 0;
    const rafScan = window.requestAnimationFrame(() => {
      rafReveal2 = window.requestAnimationFrame(() => scanAll(true));
    });
    const settleTimer1 = window.setTimeout(() => scanAll(true), 160);
    const settleTimer2 = window.setTimeout(() => scanAll(true), 460);
    const failsafeTimer = window.setTimeout(() => {
      scanAll(true);
      const vh = window.innerHeight || 800;
      document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((el) => {
        if (!isHydratedNode(el)) return;
        const r = el.getBoundingClientRect();
        if (r.top < vh && r.bottom > 0) {
          el.setAttribute("data-revealed", "true");
        }
      });
    }, 1200);

    const onScrollCatchup = () => {
      if (scrollRevealRaf) return;
      scrollRevealRaf = window.requestAnimationFrame(() => {
        scrollRevealRaf = 0;
        promoteAutoReveals();
        document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((el) => observeNode(el, true));
      });
    };
    window.addEventListener("scroll", onScrollCatchup, { passive: true });
    window.addEventListener("resize", onScrollCatchup, { passive: true });

    const mo = new MutationObserver((mutations) => {
      let hasNewNodes = false;
      for (const m of mutations) {
        if (m.addedNodes.length > 0) {
          hasNewNodes = true;
          break;
        }
      }
      if (!hasNewNodes) return;
      promoteAutoReveals();
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (!(node instanceof HTMLElement)) continue;
          if (node.matches(REVEAL_SELECTOR)) observeNode(node, false);
          if (node.matches(CARD_SELECTOR)) observeCard(node);
          node.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((child) => observeNode(child, false));
          node.querySelectorAll<HTMLElement>(CARD_SELECTOR).forEach(observeCard);
        }
      }
      document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((el) => observeNode(el, true));
      document.querySelectorAll<HTMLElement>(CARD_SELECTOR).forEach(observeCard);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    const onMotionChange = () => {
      if (motionQuery.matches) {
        root.classList.remove("trishul-io-ready");
        document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((el) => {
          if (isHydratedNode(el)) {
            el.setAttribute("data-revealed", "true");
          }
        });
        document.querySelectorAll<HTMLElement>(CARD_SELECTOR).forEach((c) => {
          c.removeAttribute("data-touch-active");
        });
      }
    };
    motionQuery.addEventListener("change", onMotionChange);

    return () => {
      window.cancelAnimationFrame(rafScan);
      if (rafReveal2) window.cancelAnimationFrame(rafReveal2);
      if (scrollRevealRaf) window.cancelAnimationFrame(scrollRevealRaf);
      window.clearTimeout(settleTimer1);
      window.clearTimeout(settleTimer2);
      window.clearTimeout(failsafeTimer);
      if (pollTimer !== null) window.clearTimeout(pollTimer);
      window.removeEventListener("scroll", onScrollCatchup);
      window.removeEventListener("resize", onScrollCatchup);
      motionQuery.removeEventListener("change", onMotionChange);
      mo.disconnect();
      io.disconnect();
      centerCardIo?.disconnect();
    };
  }, [pathname]);

  return null;
}
