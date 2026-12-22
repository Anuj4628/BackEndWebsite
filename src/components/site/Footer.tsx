import type { CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { company, offices } from "@/data/company";
import { groupCompaniesTimeline, modiGroupParent } from "@/data/group";
import { materials } from "@/data/materials";
import { BrandLogo } from "@/components/site/BrandLogo";

export function Footer() {
  const featured = materials.filter((m) => m.family !== "carbon").slice(0, 8);
  return (
    <footer className="border-t border-border bg-card/40">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-14 md:grid-cols-4 md:px-10">
        <div>
          <div data-reveal="item" style={{ "--reveal-delay": "0ms" } as CSSProperties}>
            <BrandLogo className="w-[260px] sm:w-[290px] max-w-full" />
          </div>
          <p
            data-reveal="item"
            style={{ "--reveal-delay": "70ms" } as CSSProperties}
            className="mt-3 text-sm leading-relaxed text-muted-foreground"
          >
            {company.tagline}
          </p>
          <div
            data-reveal="item"
            style={{ "--reveal-delay": "95ms" } as CSSProperties}
            className="mt-4 flex items-center gap-2.5"
            aria-label="Official social media profiles"
          >
            <a
              href={company.social.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Trishul Metals & Alloys on LinkedIn"
              title="LinkedIn"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[5px] bg-[#0A66C2] text-white transition-opacity hover:opacity-85"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
              </svg>
            </a>
            <a
              href={company.social.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Trishul Metals & Alloys on Instagram"
              title="Instagram"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#515BD4] text-white transition-opacity hover:opacity-85"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
              </svg>
            </a>
            <a
              href={company.social.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Trishul Metals & Alloys on Facebook"
              title="Facebook"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[5px] bg-[#1877F2] text-white transition-opacity hover:opacity-85"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
            </a>
          </div>
          <div className="mt-5 space-y-5">
            {offices.map((o, idx) => (
              <div
                key={o.id}
                data-reveal="item"
                style={{ "--reveal-delay": `${110 + idx * 70}ms` } as CSSProperties}
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
                  {o.flag} · {o.city}
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  {o.role}
                </p>
                <address className="mt-2 not-italic text-sm leading-relaxed text-muted-foreground">
                  {o.lines.map((l) => (
                    <span key={l} className="block">
                      {l}
                    </span>
                  ))}
                </address>
                <a href={`mailto:${o.email}`} className="mt-1 block text-sm text-primary">
                  {o.email}
                </a>
                <a href={o.phoneHref} className="text-sm text-primary">
                  {o.phone}
                </a>
                <a
                  href={o.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block text-sm text-muted-foreground hover:text-primary"
                >
                  View on Google Maps ↗
                </a>
                {o.visitNote ? (
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{o.visitNote}</p>
                ) : null}
              </div>
            ))}
          </div>
        </div>

        <div>
          <p data-reveal="label" className="eyebrow trishul-text-glow">
            CRA grades
          </p>
          <ul
            data-reveal="item"
            style={{ "--reveal-delay": "75ms" } as CSSProperties}
            className="mt-4 space-y-2"
          >
            {featured.map((m) => (
              <li key={m.slug}>
                <Link
                  to="/materials/$slug"
                  params={{ slug: m.slug }}
                  className="text-sm text-muted-foreground hover:text-primary"
                >
                  {m.name}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/materials" className="text-sm text-primary">
                All CRA grades →
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p
            data-reveal="label"
            style={{ "--reveal-delay": "40ms" } as CSSProperties}
            className="eyebrow trishul-text-glow"
          >
            Products
          </p>
          <ul
            data-reveal="item"
            style={{ "--reveal-delay": "115ms" } as CSSProperties}
            className="mt-4 space-y-2"
          >
            <li>
              <a href="/products#flanges" className="text-sm text-muted-foreground hover:text-primary">
                Flanges
              </a>
            </li>
            <li>
              <a href="/products#buttweld-fittings" className="text-sm text-muted-foreground hover:text-primary">
                Pipe Fittings
              </a>
            </li>
            <li>
              <Link to="/matrix" className="text-sm text-muted-foreground hover:text-primary">
                Grade × product directory
              </Link>
            </li>
            <li>
              <Link to="/technical" className="text-sm text-muted-foreground hover:text-primary">
                Technical knowledge centre
              </Link>
            </li>
            <li>
              <Link to="/industries" className="text-sm text-muted-foreground hover:text-primary">
                Industries served
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p
            data-reveal="label"
            style={{ "--reveal-delay": "80ms" } as CSSProperties}
            className="eyebrow trishul-text-glow"
          >
            Company
          </p>
          <ul
            data-reveal="item"
            style={{ "--reveal-delay": "155ms" } as CSSProperties}
            className="mt-4 space-y-2"
          >
            <li>
              <Link to="/about" className="text-sm text-muted-foreground hover:text-primary">
                About Trishul
              </Link>
            </li>
            <li>
              <Link to="/quality" className="text-sm text-muted-foreground hover:text-primary">
                Quality assurance
              </Link>
            </li>
            <li>
              <Link to="/vendor-registration" className="text-sm text-muted-foreground hover:text-primary">
                Vendor onboarding pack
              </Link>
            </li>
            <li>
              <Link to="/faq" className="text-sm text-muted-foreground hover:text-primary">
                Procurement FAQ
              </Link>
            </li>
            <li>
              <Link to="/rfq" className="text-sm text-muted-foreground hover:text-primary">
                Request for quotation
              </Link>
            </li>
            <li>
              <Link to="/contact" className="text-sm text-muted-foreground hover:text-primary">
                Contact
              </Link>
            </li>
            <li>
              <Link to="/portal" className="text-sm text-muted-foreground hover:text-primary">
                Customer portal
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="text-sm text-muted-foreground hover:text-primary">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/terms" className="text-sm text-muted-foreground hover:text-primary">
                Terms of Service
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border px-5 py-6 md:px-10">
        <div
          data-reveal="item"
          style={{ "--reveal-delay": "80ms" } as CSSProperties}
          className="mx-auto flex w-full max-w-7xl flex-col gap-3 md:flex-row md:items-center md:justify-between"
        >
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              © {new Date().getFullYear()} {company.legalName} · Grades supplied subject to availability and specification review
            </p>
            <p className="text-[11px] text-muted-foreground/80">
              A <strong className="text-foreground">{modiGroupParent.name}</strong> company ·{" "}
              {groupCompaniesTimeline.map((item) => item.name).join(" · ")}
            </p>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            Mumbai &amp; Kalamboli, India
          </p>
        </div>
      </div>
    </footer>
  );
}
