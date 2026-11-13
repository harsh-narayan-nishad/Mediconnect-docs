"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

const HIT = "search-hit";
const ACTIVE = "search-hit-active";
/** Text inside these is never marked: heading anchors, diagrams, buttons. */
const SKIP = ".anchor, .doc-diagram, button, script, style";

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Removes earlier highlights so the text is back to plain nodes. */
function clear(root: HTMLElement) {
  root.querySelectorAll(`mark.${HIT}`).forEach((m) => {
    const parent = m.parentNode;
    if (!parent) return;
    parent.replaceChild(document.createTextNode(m.textContent ?? ""), m);
    parent.normalize();
  });
}

/** Wraps every match of the searched words in <mark class="search-hit"> and returns the marks in page order. */
function mark(root: HTMLElement, words: string[]): HTMLElement[] {
  const pattern = `(${words.map(escapeRe).join("|")})`;
  const re = new RegExp(pattern, "gi"); // for split (capturing group keeps the matches)
  const has = new RegExp(pattern, "i"); // for testing: no global flag, so no lastIndex carried between nodes
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeValue && n.parentElement && !n.parentElement.closest(SKIP) && has.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  const nodes: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n as Text);
  const marks: HTMLElement[] = [];
  for (const node of nodes) {
    const parts = (node.nodeValue ?? "").split(re);
    const frag = document.createDocumentFragment();
    parts.forEach((part, i) => {
      if (!part) return;
      if (i % 2 === 1) {
        const m = document.createElement("mark");
        m.className = HIT;
        m.textContent = part;
        marks.push(m);
        frag.appendChild(m);
      } else frag.appendChild(document.createTextNode(part));
    });
    node.parentNode?.replaceChild(frag, node);
  }
  return marks;
}

/**
 * When a page is opened from the docs search (`?q=…`), highlights every occurrence of the searched words in the
 * article and scrolls to the first one inside the chosen section (the `#heading` in the link), or the first on the page.
 */
export function SearchHighlight({ root, html }: { root: React.RefObject<HTMLElement>; html: string }) {
  const q = useSearchParams()?.get("q")?.trim() ?? "";
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    clear(el);
    const words = q.split(/\s+/).filter((w) => w.length > 0).sort((a, b) => b.length - a.length);
    if (words.length === 0) return;
    const marks = mark(el, words);
    if (marks.length === 0) return;
    const id = decodeURIComponent(window.location.hash.slice(1));
    const heading = id ? document.getElementById(id) : null;
    const target = (heading && marks.find((m) => heading.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING)) || marks[0];
    target.classList.add(ACTIVE);
    const t = window.setTimeout(() => target.scrollIntoView({ block: "center", behavior: "smooth" }), 120);
    return () => window.clearTimeout(t);
  }, [q, html, root]);
  return null;
}
