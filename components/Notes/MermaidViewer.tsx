"use client";

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Copy, Maximize2, Minimize2, Pause, Play, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";

const MIN = 0.2;
const MAX = 6;
const STEP = 80; // px moved by one arrow press

/* Mermaid and its ELK layout (orthogonal edges with line hops, like GitHub's viewer) are loaded on demand from a CDN, so nothing to install. */
const MERMAID_URL = "https://cdn.jsdelivr.net/npm/mermaid@11.16.1/dist/mermaid.esm.min.mjs";
const ELK_URL = "https://cdn.jsdelivr.net/npm/@mermaid-js/layout-elk@0.2.3/dist/mermaid-layout-elk.esm.min.mjs";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MermaidApi = any;
let mermaidPromise: Promise<MermaidApi> | null = null;
function loadMermaid(): Promise<MermaidApi> {
  if (!mermaidPromise) {
    mermaidPromise = (async () => {
      const mermaid = (await import(/* webpackIgnore: true */ MERMAID_URL)).default;
      try {
        const elk = (await import(/* webpackIgnore: true */ ELK_URL)).default;
        mermaid.registerLayoutLoaders(elk);
      } catch {
        /* without ELK the default layout is used */
      }
      return mermaid;
    })().catch((e) => { mermaidPromise = null; throw e; });
  }
  return mermaidPromise;
}

/*
 * Apple-style palette for every diagram: quiet neutral surfaces, hairline borders, grey connectors and system blue
 * as the single accent. Light uses Apple's #f5f5f7 / #d2d2d7 / #1d1d1f / #0071e3; dark uses #1d1d1f / #424245 / #f5f5f7 / #2997ff.
 */
function appleTheme(dark: boolean): Record<string, string | boolean> {
  const c = dark
    ? { frame: "#000000", card: "#1c1c1e", card2: "#2c2c2e", border: "#38383a", text: "#f5f5f7", muted: "#aeaeb2", line: "#8e8e93", accent: "#2997ff", accentSoft: "#0b2a4a" }
    : { frame: "#f5f5f7", card: "#ffffff", card2: "#fbfbfd", border: "#e5e5ea", text: "#1d1d1f", muted: "#6e6e73", line: "#6e6e73", accent: "#0071e3", accentSoft: "#e8f1fd" };
  return {
    darkMode: dark,
    background: c.frame,
    fontSize: "16px",
    // nodes (flowchart, state, class): solid cards, full-strength text
    primaryColor: c.card, primaryTextColor: c.text, primaryBorderColor: c.border,
    secondaryColor: c.card2, secondaryTextColor: c.text, secondaryBorderColor: c.border,
    tertiaryColor: c.card2, tertiaryTextColor: c.text, tertiaryBorderColor: c.border,
    mainBkg: c.card, nodeBorder: c.border, nodeTextColor: c.text, textColor: c.text, titleColor: c.text,
    lineColor: c.line, defaultLinkColor: c.line, arrowheadColor: c.line,
    edgeLabelBackground: c.frame, clusterBkg: c.card2, clusterBorder: c.border,
    // notes and highlights: the one accent (Apple system blue)
    noteBkgColor: c.accentSoft, noteTextColor: c.text, noteBorderColor: c.accent,
    // sequence diagrams
    actorBkg: c.card, actorBorder: c.border, actorTextColor: c.text, actorLineColor: c.border,
    signalColor: c.line, signalTextColor: c.text, labelBoxBkgColor: c.card, labelBoxBorderColor: c.border, labelTextColor: c.text,
    loopTextColor: c.text, activationBkgColor: c.card2, activationBorderColor: c.border, sequenceNumberColor: c.frame,
    // state diagrams
    stateBkg: c.card, stateLabelColor: c.text, compositeBackground: c.card2, altBackground: c.card2, transitionColor: c.line, transitionLabelColor: c.text,
    specialStateColor: c.accent, innerEndBackground: c.accent, labelColor: c.text, // start / end dots in Apple blue
    // ER diagrams
    attributeBackgroundColorOdd: c.card, attributeBackgroundColorEven: c.card2,
  };
}

/* Apple card language: rounded cards, hairline borders, a soft layered shadow, medium-weight dark text. */
const APPLE_CSS = `
  .node rect, .node .label-container, rect.actor, .stateGroup rect, .er.entityBox { rx: 12px; ry: 12px; }
  .node rect, .node polygon, .node circle, .node path, rect.actor, .er.entityBox, .er.attributeBoxOdd, .er.attributeBoxEven { stroke-width: 1px; }
  .node rect, .node polygon, .node .label-container, rect.actor, .stateGroup rect { filter: drop-shadow(0 1px 1px rgba(0,0,0,.04)) drop-shadow(0 4px 14px rgba(0,0,0,.08)); }
  .nodeLabel, .label, .actor, .messageText, .noteText, .er.entityLabel, .er.relationshipLabel, .stateLabel, .edgeLabel { font-weight: 500; }
  .edgeLabel, .edgeLabel p, .edgeLabel span { border-radius: 6px; padding: 0 4px; }
  .flowchart-link, .messageLine0, .messageLine1, .transition, .relationshipLine { stroke-width: 1.5px; }
`;

let counter = 0;
const isDark = () => {
  const el = document.documentElement;
  return el.classList.contains("dark") || el.dataset.theme === "dark" || (!el.dataset.theme && !el.classList.contains("light") && window.matchMedia?.("(prefers-color-scheme: dark)").matches);
};

/**
 * A Mermaid diagram you can work with, like GitHub's viewer: drag to pan, buttons (or the arrow keys) to move,
 * zoom in/out (Ctrl/Cmd + wheel, pinch-free buttons), reset, expand to full screen and copy the source.
 */
export function MermaidViewer({ source }: { source: string }) {
  const idRef = useRef(`mmd-${++counter}`);
  const frame = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const natural = useRef({ w: 0, h: 0 });
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [failReason, setFailReason] = useState("");
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [full, setFull] = useState(false);
  const [copied, setCopied] = useState(false);
  const [playing, setPlaying] = useState(false); // arrow motion: off by default, toggled with the play / pause button
  const [dragging, setDragging] = useState(false);
  const [dark, setDark] = useState(false);
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);

  // Follow the site's light/dark switch.
  useEffect(() => {
    setDark(isDark());
    const mo = new MutationObserver(() => setDark(isDark()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
    return () => mo.disconnect();
  }, []);

  // Render with Mermaid (loaded on demand so it never weighs on pages without diagrams).
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const mermaid = await loadMermaid();
        // suppressErrorRendering: on a syntax error Mermaid would otherwise append its "Syntax error in text" graphic to <body>,
        // which shows up below the footer. Errors are handled here instead (fallback to the plain source).
        // The real page font, not "inherit": Mermaid measures labels in a detached element where "inherit" resolves to a
        // different font, which made boxes too narrow and cut labels off. Wait for the font so it measures what is drawn.
        await document.fonts?.ready;
        const base = { startOnLoad: false, securityLevel: "strict", theme: "base", themeVariables: appleTheme(dark), themeCSS: APPLE_CSS, fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif", suppressErrorRendering: true,
          // Labels wrap only at spaces; 320px (default 200) fits long unbroken words such as API paths.
          flowchart: { wrappingWidth: 320 } };
        // Mermaid renders into a temporary element in <body> ("d" + id); make sure none is ever left behind.
        const tryRender = async (id: string) => {
          try { return await mermaid.render(id, source); } finally { document.getElementById(`d${id}`)?.remove(); document.getElementById(id)?.remove(); }
        };
        mermaid.initialize({ ...base, layout: "elk" });
        let out;
        try {
          out = await tryRender(`${idRef.current}-${Date.now()}`);
        } catch {
          mermaid.initialize({ ...base, layout: "dagre" });
          out = await tryRender(`${idRef.current}-b-${Date.now()}`);
        }
        if (alive) { setSvg(out.svg); setFailed(false); }
      } catch (e) {
        if (alive) { setFailed(true); setFailReason(e instanceof Error ? e.message.split("\n")[0] : String(e)); }
      }
    })();
    return () => { alive = false; };
  }, [source, dark]);

  const fit = useCallback(() => {
    const f = frame.current;
    const svgEl = stage.current?.querySelector("svg");
    if (!f || !svgEl) return;
    const vb = svgEl.viewBox?.baseVal;
    const w = vb && vb.width ? vb.width : svgEl.getBoundingClientRect().width;
    const h = vb && vb.height ? vb.height : svgEl.getBoundingClientRect().height;
    svgEl.setAttribute("width", String(w));
    svgEl.setAttribute("height", String(h));
    (svgEl as SVGSVGElement).style.maxWidth = "none";
    natural.current = { w, h };
    // Fill the frame (up to 3x): a small diagram is scaled up to be readable, not left tiny in a corner.
    const k = Math.min(3, (f.clientWidth - 48) / w, (f.clientHeight - 48) / h);
    const kk = Math.max(MIN, k);
    setView({ k: kk, x: (f.clientWidth - w * kk) / 2, y: Math.max(16, (f.clientHeight - h * kk) / 2) });
  }, []);

  useEffect(() => { if (svg) fit(); }, [svg, full, fit]);

  // Zoom by resizing the SVG itself (vector re-render), not by CSS-scaling a bitmap, so text and lines stay sharp at every zoom.
  useLayoutEffect(() => {
    const svgEl = stage.current?.querySelector("svg");
    const { w, h } = natural.current;
    if (!svgEl || !w || !h) return;
    svgEl.setAttribute("width", String(w * view.k));
    svgEl.setAttribute("height", String(h * view.k));
  }, [view.k, svg]);

  const svgHtml = useMemo(() => ({ __html: svg ?? "" }), [svg]); // stable object: React must not re-insert the SVG on every pan

  const zoomAt = (factor: number, cx?: number, cy?: number) =>
    setView((v) => {
      const f = frame.current;
      const px = cx ?? (f ? f.clientWidth / 2 : 0);
      const py = cy ?? (f ? f.clientHeight / 2 : 0);
      const k = Math.min(MAX, Math.max(MIN, v.k * factor));
      const r = k / v.k;
      return { k, x: px - (px - v.x) * r, y: py - (py - v.y) * r };
    });
  const pan = (dx: number, dy: number) => setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));

  useEffect(() => {
    const f = frame.current;
    if (!f) return;
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return; // plain wheel keeps scrolling the page
      e.preventDefault();
      const r = f.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top);
    };
    f.addEventListener("wheel", onWheel, { passive: false });
    return () => f.removeEventListener("wheel", onWheel);
  }, [svg, full]);

  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [full]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(source); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const map: Record<string, () => void> = {
      ArrowUp: () => pan(0, STEP), ArrowDown: () => pan(0, -STEP), ArrowLeft: () => pan(STEP, 0), ArrowRight: () => pan(-STEP, 0),
      "+": () => zoomAt(1.25), "=": () => zoomAt(1.25), "-": () => zoomAt(1 / 1.25), "0": fit,
    };
    const run = map[e.key];
    if (run) { e.preventDefault(); run(); }
  };

  const btn = "flex h-8 w-8 items-center justify-center rounded-lg border border-overlay/10 bg-canvas text-ink-muted shadow-sm transition-colors hover:bg-overlay/10 hover:text-ink active:scale-95";

  if (failed) {
    return (
      <div className="doc-diagram-fallback my-8 rounded-[32px] border border-overlay/10 bg-canvas-raised p-5">
        {/* Say plainly that this is a failed diagram, not a text diagram, and why (e.g. the diagram library could not load). */}
        <p role="alert" className="!my-0 text-sm text-ink">This diagram could not be drawn in this browser. Reload the page; if it stays, the reason is: <span className="text-ink-muted">{failReason || "unknown"}</span></p>
        <details className="mt-3 text-sm text-ink-muted"><summary className="cursor-pointer">Show diagram source</summary><pre data-lang="mermaid"><code>{source}</code></pre></details>
      </div>
    );
  }

  return (
    <div className={full ? "fixed inset-0 z-[90] flex flex-col bg-canvas p-3 pt-[4.5rem] sm:p-6 sm:pt-[5.5rem]" : "relative my-8"}>
      <div
        ref={frame}
        data-playing={playing ? "true" : "false"}
        tabIndex={0}
        role="group"
        aria-label="Diagram. Drag to move, use the buttons or arrow keys to pan, plus and minus to zoom."
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("[data-ctl]")) return;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
          setDragging(true);
        }}
        onPointerMove={(e) => { const d = drag.current; if (d) setView((v) => ({ ...v, x: d.vx + e.clientX - d.x, y: d.vy + e.clientY - d.y })); }}
        onPointerUp={() => { drag.current = null; setDragging(false); }}
        onPointerCancel={() => { drag.current = null; setDragging(false); }}
        className={`relative select-none overflow-hidden diagram-frame rounded-[32px] border border-overlay/10 outline-none focus-visible:ring-2 focus-visible:ring-[#306fdb]/50 ${full ? "min-h-0 flex-1" : "h-[min(78vh,680px)]"} ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
        style={{ touchAction: "none" }}
      >
        {svg ? (
          <div ref={stage} className="absolute left-0 top-0" style={{ transform: `translate(${view.x}px, ${view.y}px)` }} dangerouslySetInnerHTML={svgHtml} />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-ink-muted">Drawing diagram…</div>
        )}

        {/* top-right: play / pause the arrow motion, expand, copy */}
        <div data-ctl className="absolute right-3 top-3 flex gap-1.5">
          <button type="button" onClick={() => setPlaying((v) => !v)} aria-pressed={playing} aria-label={playing ? "Pause arrow motion" : "Play arrow motion"} title={playing ? "Pause" : "Play"} className={btn}>
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button type="button" onClick={() => setFull((v) => !v)} aria-label={full ? "Exit full screen" : "Expand diagram"} title={full ? "Exit full screen" : "Expand"} className={btn}>
            {full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          <button type="button" onClick={copy} aria-label="Copy diagram source" title="Copy source" className={btn}>
            {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>

        {/* bottom-right: the pad — arrows around reset, zoom */}
        <div data-ctl className="absolute bottom-3 right-3 flex items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <button type="button" onClick={() => zoomAt(1.25)} aria-label="Zoom in" title="Zoom in" className={btn}><ZoomIn className="h-4 w-4" /></button>
            <button type="button" onClick={() => zoomAt(1 / 1.25)} aria-label="Zoom out" title="Zoom out" className={btn}><ZoomOut className="h-4 w-4" /></button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            <span />
            <button type="button" onClick={() => pan(0, STEP)} aria-label="Move up" title="Up" className={btn}><ArrowUp className="h-4 w-4" /></button>
            <span />
            <button type="button" onClick={() => pan(STEP, 0)} aria-label="Move left" title="Left" className={btn}><ArrowLeft className="h-4 w-4" /></button>
            <button type="button" onClick={fit} aria-label="Reset view" title="Reset" className={btn}><RotateCcw className="h-4 w-4" /></button>
            <button type="button" onClick={() => pan(-STEP, 0)} aria-label="Move right" title="Right" className={btn}><ArrowRight className="h-4 w-4" /></button>
            <span />
            <button type="button" onClick={() => pan(0, -STEP)} aria-label="Move down" title="Down" className={btn}><ArrowDown className="h-4 w-4" /></button>
            <span />
          </div>
        </div>
      </div>
      <p className="mt-2 px-2 text-center text-xs text-ink-muted">Drag to move · Ctrl/⌘ + scroll to zoom · arrow keys, + and − work too</p>
    </div>
  );
}
