import React from "react";

export interface DiagramCardProps {
  title: string;
  subtitle?: string;
  labels: string[];
  children: React.ReactNode;
}

function DiagramCard({ title, subtitle, labels, children }: DiagramCardProps) {
  return (
    <div className="flex flex-col rounded-md border border-border bg-white p-4 sm:p-5 shadow-xs transition-colors hover:border-primary/40">
      <div className="mb-3 flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div>
          <h4 className="font-display text-sm font-bold text-slate-900 leading-snug">{title}</h4>
          {subtitle && <p className="mt-0.5 font-mono text-[11px] text-slate-500">{subtitle}</p>}
        </div>
        <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-600">
          {labels.join(" · ")}
        </span>
      </div>
      <div className="flex flex-1 items-center justify-center py-2">
        {children}
      </div>
    </div>
  );
}

/** Shared SVG hatch pattern for cross-sectioned engineering drawings */
function HatchDefs({ id }: { id: string }) {
  return (
    <defs>
      <pattern id={id} width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
        <line x1="0" y1="0" x2="0" y2="6" stroke="#334155" strokeWidth="1.1" />
      </pattern>
    </defs>
  );
}

/* ============================================================================
 * A. FLANGES (6 Diagrams)
 * ========================================================================== */

export function FlangesDiagramsSection() {
  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-display text-base font-bold text-foreground">
            Flange Technical Engineering Diagrams
          </h4>
          <p className="text-xs text-muted-foreground">
            ASME B16.5 / B16.47 cross-sectional dimensional references (A, B, D, O, Q, R, T, W, X, Y, t<sub>f</sub>)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 1. Threaded Flange */}
        <DiagramCard title="Threaded Flange" subtitle="NPT / Tapered Thread Bore" labels={["X", "Q", "T", "Y", "tf", "R", "W", "O"]}>
          <svg viewBox="0 0 280 155" className="w-full max-w-[280px] h-auto" role="img" aria-label="Threaded Flange dimensional diagram">
            <HatchDefs id="hatch-flange-threaded" />
            {/* Dimension X (top hub OD) */}
            <line x1="88" y1="16" x2="88" y2="42" stroke="#475569" strokeWidth="0.9" />
            <line x1="192" y1="16" x2="192" y2="42" stroke="#475569" strokeWidth="0.9" />
            <line x1="88" y1="22" x2="132" y2="22" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="22" x2="192" y2="22" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="25" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">X</text>

            {/* Dimension Q (thread bore) */}
            <line x1="106" y1="30" x2="106" y2="48" stroke="#475569" strokeWidth="0.9" />
            <line x1="174" y1="30" x2="174" y2="48" stroke="#475569" strokeWidth="0.9" />
            <line x1="106" y1="36" x2="132" y2="36" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="36" x2="174" y2="36" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="39" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">Q</text>

            {/* Flange cross-section left & right */}
            <path d="M30,62 L88,62 L92,46 L106,46 L106,96 L90,96 L90,101 L30,101 Z" fill="url(#hatch-flange-threaded)" stroke="#0f172a" strokeWidth="1.4" />
            <path d="M174,46 L188,46 L192,62 L250,62 L250,101 L190,101 L190,96 L174,96 Z" fill="url(#hatch-flange-threaded)" stroke="#0f172a" strokeWidth="1.4" />

            {/* Bolt holes */}
            <rect x="46" y="62" width="12" height="39" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
            <rect x="222" y="62" width="12" height="39" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
            <line x1="52" y1="54" x2="52" y2="128" stroke="#64748b" strokeWidth="0.8" strokeDasharray="4 2" />
            <line x1="228" y1="54" x2="228" y2="128" stroke="#64748b" strokeWidth="0.8" strokeDasharray="4 2" />

            {/* Raised face */}
            <rect x="82" y="101" width="116" height="5" fill="none" stroke="#0f172a" strokeWidth="1.3" />

            {/* Thread lines */}
            <path d="M106,54 L109,57 L106,60 L109,63 L106,66 L109,69 L106,72 L109,75 L106,78 L109,81 L106,84" fill="none" stroke="#0f172a" strokeWidth="1" />
            <path d="M174,54 L171,57 L174,60 L171,63 L174,66 L171,69 L174,72 L171,75 L174,78 L171,81 L174,84" fill="none" stroke="#0f172a" strokeWidth="1" />

            {/* T (thread length) */}
            <line x1="140" y1="48" x2="140" y2="66" stroke="#475569" strokeWidth="0.9" />
            <line x1="140" y1="78" x2="140" y2="96" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="75" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">T</text>

            {/* tf & Y on right */}
            <line x1="250" y1="62" x2="266" y2="62" stroke="#475569" strokeWidth="0.9" />
            <line x1="250" y1="101" x2="266" y2="101" stroke="#475569" strokeWidth="0.9" />
            <text x="260" y="85" textAnchor="middle" fontSize="9.5" fontStyle="italic" fontWeight="600" fill="#0f172a">tf</text>

            <line x1="192" y1="46" x2="274" y2="46" stroke="#475569" strokeWidth="0.9" />
            <line x1="198" y1="106" x2="274" y2="106" stroke="#475569" strokeWidth="0.9" />
            <text x="270" y="78" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">Y</text>

            {/* R, W, O at bottom */}
            <line x1="82" y1="106" x2="82" y2="118" stroke="#475569" strokeWidth="0.9" />
            <line x1="198" y1="106" x2="198" y2="118" stroke="#475569" strokeWidth="0.9" />
            <line x1="82" y1="114" x2="132" y2="114" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="114" x2="198" y2="114" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="117" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">R</text>

            <line x1="52" y1="127" x2="132" y2="127" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="127" x2="228" y2="127" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="130" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">W</text>

            <line x1="30" y1="101" x2="30" y2="144" stroke="#475569" strokeWidth="0.9" />
            <line x1="250" y1="101" x2="250" y2="144" stroke="#475569" strokeWidth="0.9" />
            <line x1="30" y1="140" x2="132" y2="140" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="140" x2="250" y2="140" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="143" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">O</text>
          </svg>
        </DiagramCard>

        {/* 2. Socket Welding Flange (1/2" to 2 1/2" Only) */}
        <DiagramCard title='Socket Welding Flange (1/2" to 2 1/2" Only)' subtitle="Counterbore Socket Weld" labels={["X", "B", "D", "Y", "tf", "R", "W", "O"]}>
          <svg viewBox="0 0 280 155" className="w-full max-w-[280px] h-auto" role="img" aria-label="Socket Welding Flange dimensional diagram">
            <HatchDefs id="hatch-flange-sw" />
            {/* X */}
            <line x1="88" y1="12" x2="88" y2="42" stroke="#475569" strokeWidth="0.9" />
            <line x1="192" y1="12" x2="192" y2="42" stroke="#475569" strokeWidth="0.9" />
            <line x1="88" y1="18" x2="132" y2="18" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="18" x2="192" y2="18" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="21" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">X</text>

            {/* B Col. 13 */}
            <text x="140" y="33" textAnchor="middle" fontSize="9" fontStyle="italic" fontWeight="600" fill="#0f172a">B (Col. 13)</text>

            {/* Flange cross-section with socket step */}
            <path d="M30,62 L88,62 L92,46 L104,46 L104,78 L112,78 L112,101 L30,101 Z" fill="url(#hatch-flange-sw)" stroke="#0f172a" strokeWidth="1.4" />
            <path d="M176,46 L188,46 L192,62 L250,62 L250,101 L168,101 L168,78 L176,78 Z" fill="url(#hatch-flange-sw)" stroke="#0f172a" strokeWidth="1.4" />

            {/* Bolt holes */}
            <rect x="46" y="62" width="12" height="39" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
            <rect x="222" y="62" width="12" height="39" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />

            {/* Raised face */}
            <rect x="82" y="101" width="116" height="5" fill="none" stroke="#0f172a" strokeWidth="1.3" />

            {/* D (socket depth) */}
            <text x="140" y="66" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">D</text>
            {/* B Col. 15 */}
            <text x="140" y="96" textAnchor="middle" fontSize="9" fontStyle="italic" fontWeight="600" fill="#0f172a">B (Col. 15)</text>

            {/* tf & Y */}
            <text x="260" y="85" textAnchor="middle" fontSize="9.5" fontStyle="italic" fontWeight="600" fill="#0f172a">tf</text>
            <text x="270" y="78" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">Y</text>

            {/* R, W, O */}
            <line x1="82" y1="114" x2="132" y2="114" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="114" x2="198" y2="114" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="117" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">R</text>

            <line x1="52" y1="127" x2="132" y2="127" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="127" x2="228" y2="127" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="130" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">W</text>

            <line x1="30" y1="140" x2="132" y2="140" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="140" x2="250" y2="140" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="143" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">O</text>
          </svg>
        </DiagramCard>

        {/* 3. Slip-On Welding Flange */}
        <DiagramCard title="Slip-On Welding Flange" subtitle="Hubbed Slip-On Bore" labels={["X", "B", "Y", "tf", "R", "W", "O"]}>
          <svg viewBox="0 0 280 155" className="w-full max-w-[280px] h-auto" role="img" aria-label="Slip-On Welding Flange dimensional diagram">
            <HatchDefs id="hatch-flange-so" />
            {/* X */}
            <line x1="88" y1="16" x2="88" y2="42" stroke="#475569" strokeWidth="0.9" />
            <line x1="192" y1="16" x2="192" y2="42" stroke="#475569" strokeWidth="0.9" />
            <line x1="88" y1="22" x2="132" y2="22" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="22" x2="192" y2="22" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="25" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">X</text>

            {/* B */}
            <line x1="106" y1="30" x2="106" y2="48" stroke="#475569" strokeWidth="0.9" />
            <line x1="174" y1="30" x2="174" y2="48" stroke="#475569" strokeWidth="0.9" />
            <line x1="106" y1="36" x2="132" y2="36" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="36" x2="174" y2="36" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="39" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">B</text>

            {/* Flange cross-section */}
            <path d="M30,62 L88,62 L92,46 L106,46 L106,101 L30,101 Z" fill="url(#hatch-flange-so)" stroke="#0f172a" strokeWidth="1.4" />
            <path d="M174,46 L188,46 L192,62 L250,62 L250,101 L174,101 Z" fill="url(#hatch-flange-so)" stroke="#0f172a" strokeWidth="1.4" />

            {/* Bolt holes */}
            <rect x="46" y="62" width="12" height="39" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
            <rect x="222" y="62" width="12" height="39" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />

            {/* Raised face */}
            <rect x="82" y="101" width="116" height="5" fill="none" stroke="#0f172a" strokeWidth="1.3" />

            {/* tf & Y */}
            <text x="260" y="85" textAnchor="middle" fontSize="9.5" fontStyle="italic" fontWeight="600" fill="#0f172a">tf</text>
            <text x="270" y="78" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">Y</text>

            {/* R, W, O */}
            <line x1="82" y1="114" x2="132" y2="114" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="114" x2="198" y2="114" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="117" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">R</text>

            <line x1="52" y1="127" x2="132" y2="127" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="127" x2="228" y2="127" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="130" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">W</text>

            <line x1="30" y1="140" x2="132" y2="140" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="140" x2="250" y2="140" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="143" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">O</text>
          </svg>
        </DiagramCard>

        {/* 4. Blind Flange */}
        <DiagramCard title="Blind Flange" subtitle="Solid Pipe Closure" labels={["O", "tf", "R", "W"]}>
          <svg viewBox="0 0 280 155" className="w-full max-w-[280px] h-auto" role="img" aria-label="Blind Flange dimensional diagram">
            <HatchDefs id="hatch-flange-blind" />
            {/* O at top */}
            <line x1="30" y1="30" x2="30" y2="58" stroke="#475569" strokeWidth="0.9" />
            <line x1="250" y1="30" x2="250" y2="58" stroke="#475569" strokeWidth="0.9" />
            <line x1="30" y1="36" x2="132" y2="36" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="36" x2="250" y2="36" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="39" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">O</text>

            {/* Solid flange body */}
            <rect x="30" y="62" width="220" height="39" fill="url(#hatch-flange-blind)" stroke="#0f172a" strokeWidth="1.4" />

            {/* Bolt holes */}
            <rect x="46" y="62" width="12" height="39" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
            <rect x="222" y="62" width="12" height="39" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />

            {/* Raised face */}
            <rect x="82" y="101" width="116" height="5" fill="none" stroke="#0f172a" strokeWidth="1.3" />

            {/* tf */}
            <line x1="250" y1="62" x2="266" y2="62" stroke="#475569" strokeWidth="0.9" />
            <line x1="250" y1="101" x2="266" y2="101" stroke="#475569" strokeWidth="0.9" />
            <text x="260" y="85" textAnchor="middle" fontSize="9.5" fontStyle="italic" fontWeight="600" fill="#0f172a">tf</text>

            {/* R & W */}
            <line x1="82" y1="114" x2="132" y2="114" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="114" x2="198" y2="114" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="117" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">R</text>

            <line x1="52" y1="127" x2="132" y2="127" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="127" x2="228" y2="127" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="130" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">W</text>
          </svg>
        </DiagramCard>

        {/* 5. Lapped Flange */}
        <DiagramCard title="Lapped Flange" subtitle="Lap Joint with Radiused Bore (r)" labels={["X", "B", "Y", "r", "tf", "W", "O"]}>
          <svg viewBox="0 0 280 155" className="w-full max-w-[280px] h-auto" role="img" aria-label="Lapped Flange dimensional diagram">
            <HatchDefs id="hatch-flange-lap" />
            {/* X */}
            <line x1="88" y1="16" x2="88" y2="42" stroke="#475569" strokeWidth="0.9" />
            <line x1="192" y1="16" x2="192" y2="42" stroke="#475569" strokeWidth="0.9" />
            <line x1="88" y1="22" x2="132" y2="22" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="22" x2="192" y2="22" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="25" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">X</text>

            {/* B */}
            <line x1="106" y1="30" x2="106" y2="48" stroke="#475569" strokeWidth="0.9" />
            <line x1="174" y1="30" x2="174" y2="48" stroke="#475569" strokeWidth="0.9" />
            <line x1="106" y1="36" x2="132" y2="36" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="36" x2="174" y2="36" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="39" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">B</text>

            {/* Lapped flange cross-section with radiused inner corner */}
            <path d="M30,62 L88,62 L92,46 L106,46 L106,93 Q106,101 98,101 L30,101 Z" fill="url(#hatch-flange-lap)" stroke="#0f172a" strokeWidth="1.4" />
            <path d="M174,46 L188,46 L192,62 L250,62 L250,101 L182,101 Q174,101 174,93 Z" fill="url(#hatch-flange-lap)" stroke="#0f172a" strokeWidth="1.4" />

            {/* Bolt holes */}
            <rect x="46" y="62" width="12" height="39" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
            <rect x="222" y="62" width="12" height="39" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />

            {/* Y & r */}
            <text x="140" y="75" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">Y</text>
            <text x="95" y="92" textAnchor="middle" fontSize="9.5" fontStyle="italic" fontWeight="600" fill="#0f172a">r</text>
            <text x="260" y="85" textAnchor="middle" fontSize="9.5" fontStyle="italic" fontWeight="600" fill="#0f172a">tf</text>

            {/* W & O */}
            <line x1="52" y1="120" x2="132" y2="120" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="120" x2="228" y2="120" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="123" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">W</text>

            <line x1="30" y1="136" x2="132" y2="136" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="136" x2="250" y2="136" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="139" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">O</text>
          </svg>
        </DiagramCard>

        {/* 6. Welding Neck Flange */}
        <DiagramCard title="Welding Neck Flange" subtitle="Tapered Butt-Weld Hub" labels={["A", "B", "Y", "tf", "R", "W", "O"]}>
          <svg viewBox="0 0 280 155" className="w-full max-w-[280px] h-auto" role="img" aria-label="Welding Neck Flange dimensional diagram">
            <HatchDefs id="hatch-flange-wn" />
            {/* A (bevel OD) */}
            <line x1="98" y1="16" x2="98" y2="34" stroke="#475569" strokeWidth="0.9" />
            <line x1="182" y1="16" x2="182" y2="34" stroke="#475569" strokeWidth="0.9" />
            <line x1="98" y1="22" x2="132" y2="22" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="22" x2="182" y2="22" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="25" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">A</text>

            {/* Tapered welding neck cross-section */}
            <path d="M30,66 L82,66 L98,34 L110,34 L110,101 L30,101 Z" fill="url(#hatch-flange-wn)" stroke="#0f172a" strokeWidth="1.4" />
            <path d="M170,34 L182,34 L198,66 L250,66 L250,101 L170,101 Z" fill="url(#hatch-flange-wn)" stroke="#0f172a" strokeWidth="1.4" />

            {/* Bolt holes */}
            <rect x="46" y="66" width="12" height="35" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
            <rect x="222" y="66" width="12" height="35" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />

            {/* Raised face */}
            <rect x="82" y="101" width="116" height="5" fill="none" stroke="#0f172a" strokeWidth="1.3" />

            {/* B (bore) */}
            <line x1="110" y1="68" x2="132" y2="68" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="68" x2="170" y2="68" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="71" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">B</text>

            {/* tf & Y */}
            <text x="260" y="87" textAnchor="middle" fontSize="9.5" fontStyle="italic" fontWeight="600" fill="#0f172a">tf</text>
            <text x="270" y="72" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">Y</text>

            {/* R, W, O */}
            <line x1="82" y1="114" x2="132" y2="114" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="114" x2="198" y2="114" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="117" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">R</text>

            <line x1="52" y1="127" x2="132" y2="127" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="127" x2="228" y2="127" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="130" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">W</text>

            <line x1="30" y1="140" x2="132" y2="140" stroke="#475569" strokeWidth="0.9" />
            <line x1="148" y1="140" x2="250" y2="140" stroke="#475569" strokeWidth="0.9" />
            <text x="140" y="143" textAnchor="middle" fontSize="10" fontStyle="italic" fontWeight="600" fill="#0f172a">O</text>
          </svg>
        </DiagramCard>
      </div>
    </div>
  );
}

/* ============================================================================
 * B. BUTT WELD FITTINGS (8 Diagrams)
 * ========================================================================== */

export function ButtWeldDiagramsSection() {
  return (
    <div className="mt-6 space-y-4">
      <div>
        <h4 className="font-display text-base font-bold text-foreground">
          Butt Weld Fittings — Technical Engineering Diagrams
        </h4>
        <p className="text-xs text-muted-foreground">
          ASME B16.9 / MSS SP-43 dimensional references (A, B, C, D, E, F, G, L, M, N, R, S, T)
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 1. 90° Elbow – Long Radius */}
        <DiagramCard title="90° Elbow – Long Radius" subtitle="ASME B16.9 Long Radius (1.5D)" labels={["A", "D", "T"]}>
          <svg viewBox="0 0 220 145" className="w-full max-w-[220px] h-auto" role="img" aria-label="90 Degree Long Radius Elbow diagram">
            {/* Center-to-end A (top) */}
            <line x1="70" y1="22" x2="145" y2="22" stroke="#475569" strokeWidth="0.9" />
            <line x1="70" y1="18" x2="70" y2="105" stroke="#475569" strokeWidth="0.8" strokeDasharray="3 2" />
            <line x1="145" y1="18" x2="145" y2="38" stroke="#475569" strokeWidth="0.9" />
            <text x="108" y="18" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">A</text>

            {/* Center-to-end A (left) */}
            <line x1="32" y1="62" x2="32" y2="112" stroke="#475569" strokeWidth="0.9" />
            <line x1="28" y1="62" x2="145" y2="62" stroke="#475569" strokeWidth="0.8" strokeDasharray="3 2" />
            <line x1="28" y1="112" x2="54" y2="112" stroke="#475569" strokeWidth="0.9" />
            <text x="24" y="90" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">A</text>

            {/* Elbow body */}
            <path d="M54,112 A68,68 0 0,1 145,42 L145,82 A28,28 0 0,0 94,112 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
            {/* D (OD) */}
            <line x1="145" y1="42" x2="176" y2="42" stroke="#475569" strokeWidth="0.9" />
            <line x1="145" y1="82" x2="176" y2="82" stroke="#475569" strokeWidth="0.9" />
            <line x1="170" y1="42" x2="170" y2="82" stroke="#475569" strokeWidth="0.9" />
            <text x="182" y="65" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">D</text>

            {/* T (wall thickness) */}
            <line x1="54" y1="112" x2="54" y2="132" stroke="#475569" strokeWidth="0.9" />
            <line x1="62" y1="112" x2="62" y2="132" stroke="#475569" strokeWidth="0.9" />
            <text x="72" y="130" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">T</text>
          </svg>
        </DiagramCard>

        {/* 2. 45° Elbow */}
        <DiagramCard title="45° Elbow" subtitle="ASME B16.9 45° Long Radius" labels={["B", "D", "T"]}>
          <svg viewBox="0 0 220 145" className="w-full max-w-[220px] h-auto" role="img" aria-label="45 Degree Elbow diagram">
            <path d="M84,112 L84,84 Q84,64 102,48 L128,74 Q118,82 118,92 L118,112 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
            {/* B */}
            <line x1="68" y1="62" x2="68" y2="112" stroke="#475569" strokeWidth="0.9" />
            <text x="58" y="90" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">B</text>
            {/* D */}
            <line x1="118" y1="42" x2="146" y2="70" stroke="#475569" strokeWidth="0.9" />
            <text x="144" y="50" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">D</text>
            {/* T */}
            <text x="96" y="130" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">T</text>
          </svg>
        </DiagramCard>

        {/* 3. 90° Elbow – Short Radius */}
        <DiagramCard title="90° Elbow – Short Radius" subtitle="ASME B16.9 Short Radius (1.0D)" labels={["N", "D", "T"]}>
          <svg viewBox="0 0 220 145" className="w-full max-w-[220px] h-auto" role="img" aria-label="90 Degree Short Radius Elbow diagram">
            {/* N (top) */}
            <line x1="86" y1="22" x2="140" y2="22" stroke="#475569" strokeWidth="0.9" />
            <line x1="86" y1="18" x2="86" y2="108" stroke="#475569" strokeWidth="0.8" strokeDasharray="3 2" />
            <line x1="140" y1="18" x2="140" y2="42" stroke="#475569" strokeWidth="0.9" />
            <text x="113" y="18" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">N</text>

            {/* N (left) */}
            <line x1="42" y1="62" x2="42" y2="108" stroke="#475569" strokeWidth="0.9" />
            <line x1="38" y1="62" x2="140" y2="62" stroke="#475569" strokeWidth="0.8" strokeDasharray="3 2" />
            <text x="32" y="88" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">N</text>

            {/* Short radius body */}
            <path d="M64,108 A52,52 0 0,1 140,42 L140,82 A16,16 0 0,0 104,108 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
            {/* D */}
            <line x1="140" y1="42" x2="170" y2="42" stroke="#475569" strokeWidth="0.9" />
            <line x1="140" y1="82" x2="170" y2="82" stroke="#475569" strokeWidth="0.9" />
            <line x1="164" y1="42" x2="164" y2="82" stroke="#475569" strokeWidth="0.9" />
            <text x="176" y="65" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">D</text>
            {/* T */}
            <text x="76" y="128" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">T</text>
          </svg>
        </DiagramCard>

        {/* 4. 180° Return – Short Radius */}
        <DiagramCard title="180° Return – Short Radius" subtitle="ASME B16.9 Short Radius Return" labels={["G", "M", "D", "T"]}>
          <svg viewBox="0 0 220 145" className="w-full max-w-[220px] h-auto" role="img" aria-label="180 Degree Short Radius Return diagram">
            {/* G (back to face) */}
            <line x1="34" y1="32" x2="34" y2="100" stroke="#475569" strokeWidth="0.9" />
            <line x1="30" y1="32" x2="110" y2="32" stroke="#475569" strokeWidth="0.9" />
            <text x="24" y="68" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">G</text>

            {/* 180° Return */}
            <path d="M52,100 A58,58 0 0,1 168,100 L138,100 A28,28 0 0,0 82,100 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />

            {/* M (center to center) */}
            <line x1="67" y1="100" x2="67" y2="128" stroke="#475569" strokeWidth="0.9" />
            <line x1="153" y1="100" x2="153" y2="128" stroke="#475569" strokeWidth="0.9" />
            <line x1="67" y1="124" x2="153" y2="124" stroke="#475569" strokeWidth="0.9" />
            <text x="110" y="136" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">M</text>

            {/* D & T */}
            <text x="153" y="114" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">D</text>
            <text x="44" y="114" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">T</text>
          </svg>
        </DiagramCard>

        {/* 5. 180° Return – Long Radius */}
        <DiagramCard title="180° Return – Long Radius" subtitle="ASME B16.9 Long Radius Return" labels={["F", "R", "D", "T"]}>
          <svg viewBox="0 0 220 145" className="w-full max-w-[220px] h-auto" role="img" aria-label="180 Degree Long Radius Return diagram">
            {/* F */}
            <line x1="28" y1="26" x2="28" y2="100" stroke="#475569" strokeWidth="0.9" />
            <line x1="24" y1="26" x2="110" y2="26" stroke="#475569" strokeWidth="0.9" />
            <text x="18" y="65" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">F</text>

            {/* 180° Long Return */}
            <path d="M44,100 A66,66 0 0,1 176,100 L146,100 A36,36 0 0,0 74,100 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />

            {/* R */}
            <line x1="59" y1="100" x2="59" y2="128" stroke="#475569" strokeWidth="0.9" />
            <line x1="161" y1="100" x2="161" y2="128" stroke="#475569" strokeWidth="0.9" />
            <line x1="59" y1="124" x2="161" y2="124" stroke="#475569" strokeWidth="0.9" />
            <text x="110" y="136" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">R</text>

            {/* D & T */}
            <text x="161" y="114" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">D</text>
            <text x="36" y="114" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">T</text>
          </svg>
        </DiagramCard>

        {/* 6. Equal Tee */}
        <DiagramCard title="Equal Tee" subtitle="ASME B16.9 Straight / Equal Tee" labels={["D", "C", "T"]}>
          <svg viewBox="0 0 220 145" className="w-full max-w-[220px] h-auto" role="img" aria-label="Equal Tee dimensional diagram">
            {/* Tee body */}
            <path d="M56,54 L86,54 Q94,54 94,46 L94,28 L126,28 L126,46 Q126,54 134,54 L164,54 L164,90 L56,90 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
            {/* Centerlines */}
            <line x1="48" y1="72" x2="172" y2="72" stroke="#64748b" strokeWidth="0.8" strokeDasharray="4 2" />
            <line x1="110" y1="22" x2="110" y2="96" stroke="#64748b" strokeWidth="0.8" strokeDasharray="4 2" />

            {/* D (left) */}
            <line x1="36" y1="54" x2="56" y2="54" stroke="#475569" strokeWidth="0.9" />
            <line x1="36" y1="90" x2="56" y2="90" stroke="#475569" strokeWidth="0.9" />
            <line x1="40" y1="54" x2="40" y2="90" stroke="#475569" strokeWidth="0.9" />
            <text x="30" y="75" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">D</text>

            {/* C (bottom) */}
            <line x1="56" y1="90" x2="56" y2="114" stroke="#475569" strokeWidth="0.9" />
            <line x1="110" y1="90" x2="110" y2="114" stroke="#475569" strokeWidth="0.9" />
            <line x1="164" y1="90" x2="164" y2="114" stroke="#475569" strokeWidth="0.9" />
            <line x1="56" y1="110" x2="164" y2="110" stroke="#475569" strokeWidth="0.9" />
            <text x="83" y="124" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">C</text>
            <text x="137" y="124" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">C</text>

            {/* C (right) */}
            <line x1="126" y1="28" x2="184" y2="28" stroke="#475569" strokeWidth="0.9" />
            <line x1="178" y1="28" x2="178" y2="72" stroke="#475569" strokeWidth="0.9" />
            <text x="188" y="53" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">C</text>
            <text x="48" y="102" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">T</text>
          </svg>
        </DiagramCard>

        {/* 7. Caps */}
        <DiagramCard title="Caps" subtitle="ASME B16.9 Ellipsoidal Pipe Cap" labels={["D", "E", "T"]}>
          <svg viewBox="0 0 220 145" className="w-full max-w-[220px] h-auto" role="img" aria-label="Butt Weld Pipe Cap diagram">
            {/* Cap profile */}
            <path d="M68,86 L68,72 A42,26 0 0,1 152,72 L152,86 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
            {/* D */}
            <line x1="68" y1="86" x2="68" y2="112" stroke="#475569" strokeWidth="0.9" />
            <line x1="152" y1="86" x2="152" y2="112" stroke="#475569" strokeWidth="0.9" />
            <line x1="68" y1="108" x2="152" y2="108" stroke="#475569" strokeWidth="0.9" />
            <text x="110" y="122" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">D</text>

            {/* E (length) */}
            <line x1="110" y1="46" x2="178" y2="46" stroke="#475569" strokeWidth="0.9" />
            <line x1="152" y1="86" x2="178" y2="86" stroke="#475569" strokeWidth="0.9" />
            <line x1="172" y1="46" x2="172" y2="86" stroke="#475569" strokeWidth="0.9" />
            <text x="184" y="69" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">E</text>

            {/* T */}
            <text x="54" y="82" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">T</text>
          </svg>
        </DiagramCard>

        {/* 8. Stub-End */}
        <DiagramCard title="Stub-End" subtitle="ASME B16.9 Lap Joint Stub-End" labels={["S", "L", "D"]}>
          <svg viewBox="0 0 220 145" className="w-full max-w-[220px] h-auto" role="img" aria-label="Stub-End dimensional diagram">
            {/* S (lap OD) */}
            <line x1="62" y1="20" x2="158" y2="20" stroke="#475569" strokeWidth="0.9" />
            <text x="110" y="16" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">S</text>

            {/* Stub-end profile */}
            <path d="M62,28 L158,28 L158,36 L142,42 L142,108 L78,108 L78,42 L62,36 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />

            {/* L (length) */}
            <line x1="158" y1="28" x2="180" y2="28" stroke="#475569" strokeWidth="0.9" />
            <line x1="142" y1="108" x2="180" y2="108" stroke="#475569" strokeWidth="0.9" />
            <line x1="174" y1="28" x2="174" y2="108" stroke="#475569" strokeWidth="0.9" />
            <text x="186" y="71" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">L</text>

            {/* D (pipe OD) */}
            <line x1="78" y1="124" x2="142" y2="124" stroke="#475569" strokeWidth="0.9" />
            <text x="110" y="136" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">D</text>
          </svg>
        </DiagramCard>
      </div>
    </div>
  );
}

/* ============================================================================
 * C. THREADED / FORGED FITTINGS (9 Diagrams)
 * ========================================================================== */

export function ForgedThreadedDiagramsSection() {
  return (
    <div className="mt-6 space-y-4">
      <div>
        <h4 className="font-display text-base font-bold text-foreground">
          Threaded / Forged Fittings — Technical Engineering Diagrams
        </h4>
        <p className="text-xs text-muted-foreground">
          ASME B16.11 Class 2000 / 3000 / 6000 / 9000 dimensional references (A, B, C, D, E, F, G, H, I, J, K, L)
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 1. 90° Elbows */}
        <DiagramCard title="90° Elbows" subtitle="Forged Threaded / Socket Weld" labels={["A", "B"]}>
          <svg viewBox="0 0 220 140" className="w-full max-w-[220px] h-auto" role="img" aria-label="Forged 90 Degree Elbow diagram">
            <path d="M58,42 L116,42 A36,36 0 0,1 152,78 L152,110 L114,110 L114,82 L58,82 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
            <line x1="58" y1="62" x2="133" y2="62" stroke="#64748b" strokeWidth="0.8" strokeDasharray="4 2" />
            <line x1="133" y1="36" x2="133" y2="114" stroke="#64748b" strokeWidth="0.8" strokeDasharray="4 2" />
            {/* A */}
            <line x1="58" y1="26" x2="133" y2="26" stroke="#475569" strokeWidth="0.9" />
            <text x="95" y="22" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">A</text>
            {/* B */}
            <line x1="38" y1="42" x2="38" y2="82" stroke="#475569" strokeWidth="0.9" />
            <text x="28" y="65" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">B</text>
          </svg>
        </DiagramCard>

        {/* 2. Tee */}
        <DiagramCard title="Tee" subtitle="Forged Equal / Reducing Tee" labels={["A", "B"]}>
          <svg viewBox="0 0 220 140" className="w-full max-w-[220px] h-auto" role="img" aria-label="Forged Tee diagram">
            <path d="M54,48 L88,48 L88,30 L132,30 L132,48 L166,48 L166,92 L54,92 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
            <line x1="48" y1="70" x2="172" y2="70" stroke="#64748b" strokeWidth="0.8" strokeDasharray="4 2" />
            <line x1="110" y1="24" x2="110" y2="98" stroke="#64748b" strokeWidth="0.8" strokeDasharray="4 2" />
            {/* B */}
            <line x1="38" y1="48" x2="38" y2="92" stroke="#475569" strokeWidth="0.9" />
            <text x="28" y="73" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">B</text>
            {/* A */}
            <line x1="54" y1="110" x2="110" y2="110" stroke="#475569" strokeWidth="0.9" />
            <text x="82" y="122" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">A</text>
          </svg>
        </DiagramCard>

        {/* 3. 45° Elbow */}
        <DiagramCard title="45° Elbow" subtitle="Forged 45° Elbow" labels={["B", "C"]}>
          <svg viewBox="0 0 220 140" className="w-full max-w-[220px] h-auto" role="img" aria-label="Forged 45 Degree Elbow diagram">
            <path d="M72,72 L106,38 L142,74 L142,106 L106,106 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
            <text x="72" y="48" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">B</text>
            <text x="148" y="48" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">C</text>
          </svg>
        </DiagramCard>

        {/* 4. Union */}
        <DiagramCard title="Union" subtitle="Forged 3-Piece Union" labels={["F", "L"]}>
          <svg viewBox="0 0 220 140" className="w-full max-w-[220px] h-auto" role="img" aria-label="Forged Union dimensional diagram">
            <HatchDefs id="hatch-forged-union" />
            {/* F */}
            <line x1="54" y1="22" x2="166" y2="22" stroke="#475569" strokeWidth="0.9" />
            <text x="110" y="18" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">F</text>
            {/* Union body */}
            <rect x="54" y="48" width="112" height="44" fill="url(#hatch-forged-union)" stroke="#0f172a" strokeWidth="1.4" />
            <rect x="82" y="34" width="56" height="72" fill="url(#hatch-forged-union)" stroke="#0f172a" strokeWidth="1.4" />
            <rect x="64" y="60" width="92" height="20" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
            {/* L */}
            <line x1="184" y1="34" x2="184" y2="106" stroke="#475569" strokeWidth="0.9" />
            <text x="194" y="73" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">L</text>
          </svg>
        </DiagramCard>

        {/* 5. Coupling */}
        <DiagramCard title="Coupling" subtitle="Full Coupling (Threaded / SW)" labels={["G", "H"]}>
          <svg viewBox="0 0 220 140" className="w-full max-w-[220px] h-auto" role="img" aria-label="Forged Coupling dimensional diagram">
            <HatchDefs id="hatch-forged-coupling" />
            {/* G */}
            <line x1="52" y1="26" x2="168" y2="26" stroke="#475569" strokeWidth="0.9" />
            <text x="110" y="22" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">G</text>
            {/* Coupling body */}
            <rect x="52" y="44" width="116" height="56" rx="4" fill="url(#hatch-forged-coupling)" stroke="#0f172a" strokeWidth="1.4" />
            <rect x="64" y="58" width="92" height="28" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
            {/* H */}
            <line x1="184" y1="44" x2="184" y2="100" stroke="#475569" strokeWidth="0.9" />
            <text x="194" y="75" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">H</text>
          </svg>
        </DiagramCard>

        {/* 6. Pipe Cap */}
        <DiagramCard title="Pipe Cap" subtitle="Forged Threaded / SW Cap" labels={["K", "H"]}>
          <svg viewBox="0 0 220 140" className="w-full max-w-[220px] h-auto" role="img" aria-label="Forged Pipe Cap dimensional diagram">
            <HatchDefs id="hatch-forged-cap" />
            {/* K */}
            <line x1="68" y1="26" x2="136" y2="26" stroke="#475569" strokeWidth="0.9" />
            <text x="102" y="22" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">K</text>
            {/* Cap body */}
            <rect x="68" y="44" width="68" height="56" rx="4" fill="url(#hatch-forged-cap)" stroke="#0f172a" strokeWidth="1.4" />
            <rect x="86" y="58" width="50" height="28" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
            {/* H */}
            <line x1="154" y1="44" x2="154" y2="100" stroke="#475569" strokeWidth="0.9" />
            <text x="164" y="75" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">H</text>
          </svg>
        </DiagramCard>

        {/* 7. Bushing */}
        <DiagramCard title="Bushing" subtitle="Hex Head Reducing Bushing" labels={["D", "I", "E"]}>
          <svg viewBox="0 0 220 140" className="w-full max-w-[220px] h-auto" role="img" aria-label="Forged Bushing dimensional diagram">
            <HatchDefs id="hatch-forged-bushing" />
            {/* D */}
            <line x1="62" y1="24" x2="158" y2="24" stroke="#475569" strokeWidth="0.9" />
            <text x="110" y="20" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">D</text>
            {/* Bushing head & body */}
            <path d="M62,40 L158,40 L158,54 L144,54 L144,104 L76,104 L76,54 L62,54 Z" fill="url(#hatch-forged-bushing)" stroke="#0f172a" strokeWidth="1.4" />
            <rect x="92" y="40" width="36" height="64" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
            {/* I & E */}
            <text x="46" y="50" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">I</text>
            <text x="46" y="84" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">E</text>
          </svg>
        </DiagramCard>

        {/* 8. Hex Head Plug */}
        <DiagramCard title="Hex Head Plug" subtitle="ASME B16.11 Hex Plug" labels={["D", "J"]}>
          <svg viewBox="0 0 220 140" className="w-full max-w-[220px] h-auto" role="img" aria-label="Hex Head Plug dimensional diagram">
            {/* D */}
            <line x1="64" y1="24" x2="156" y2="24" stroke="#475569" strokeWidth="0.9" />
            <text x="110" y="20" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">D</text>
            {/* Hex head */}
            <rect x="64" y="38" width="92" height="24" rx="2" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.4" />
            <line x1="88" y1="38" x2="88" y2="62" stroke="#0f172a" strokeWidth="1.1" />
            <line x1="132" y1="38" x2="132" y2="62" stroke="#0f172a" strokeWidth="1.1" />
            {/* Threaded shank */}
            <rect x="78" y="62" width="64" height="44" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.4" />
            <line x1="78" y1="70" x2="142" y2="70" stroke="#64748b" strokeWidth="0.8" />
            <line x1="78" y1="78" x2="142" y2="78" stroke="#64748b" strokeWidth="0.8" />
            <line x1="78" y1="86" x2="142" y2="86" stroke="#64748b" strokeWidth="0.8" />
            <line x1="78" y1="94" x2="142" y2="94" stroke="#64748b" strokeWidth="0.8" />
            {/* J */}
            <text x="48" y="54" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">J</text>
          </svg>
        </DiagramCard>

        {/* 9. Half Coupling */}
        <DiagramCard title="Half Coupling" subtitle="HALF COUPLING = G/2" labels={["G/2", "H"]}>
          <svg viewBox="0 0 220 140" className="w-full max-w-[220px] h-auto" role="img" aria-label="Half Coupling dimensional diagram">
            <HatchDefs id="hatch-forged-half-coupling" />
            {/* G/2 */}
            <line x1="76" y1="26" x2="144" y2="26" stroke="#475569" strokeWidth="0.9" />
            <text x="110" y="22" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">G/2</text>
            {/* Half coupling body */}
            <rect x="76" y="44" width="68" height="56" rx="2" fill="url(#hatch-forged-half-coupling)" stroke="#0f172a" strokeWidth="1.4" />
            <rect x="86" y="58" width="58" height="28" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
            {/* H */}
            <line x1="160" y1="44" x2="160" y2="100" stroke="#475569" strokeWidth="0.9" />
            <text x="170" y="75" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">H</text>
          </svg>
        </DiagramCard>
      </div>
    </div>
  );
}
