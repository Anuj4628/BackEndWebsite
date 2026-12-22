import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { askAssistant } from "@/lib/assistant.functions";

interface Msg {
  role: "user" | "assistant";
  content: string;
  sources?: { label: string; to: string }[] | undefined;
  isError?: boolean | undefined;
  retryQuestion?: string | undefined;
}

const REQUEST_TIMEOUT_MS = 25_000;

const suggestions = [
  "Can you supply UNS N08825 fittings certified to NACE with impact testing at −46 °C?",
  "What is the PREN of 2507 versus 2205, and where does 2205 stop being safe?",
  "What is the weight of 6 m of NPS 6 SCH 40 pipe in SS 316L?",
  "Which grade should I use for 12 % chloride at 90 °C in a heat exchanger?",
];

function renderInlineFormatted(text: string): React.ReactNode[] {
  // Handle markdown links like [Label](/path), bare internal paths (/path), and **bold**
  const mdNormalized = text.replace(/\[([^\]]+)\]\((\/[a-z0-9/-]*)\)/gi, "$2");
  const tokenRegex = /(\*\*[^*]+\*\*|\/(?:rfq|stock|cad|landed-cost|technical|materials|products|clients|quality|contact|tools|weight-calculator|dimensions|ratings|shipping)[a-z0-9/-]*)/g;
  const parts = mdNormalized.split(tokenRegex);

  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("/")) {
      return (
        <Link key={i} to={part} className="text-primary underline underline-offset-2">
          {part}
        </Link>
      );
    }
    return <span key={i}>{part.replace(/^\*([^*]+)\*$/, "$1")}</span>;
  });
}

/** Render assistant text: bullets, bold formatting and inline site links. */
function renderLine(line: string, key: number) {
  const isBullet = /^\s*[-*]\s+/.test(line);
  const clean = line.replace(/^\s*[-*]\s+/, "");
  const body = renderInlineFormatted(clean);
  return isBullet ? (
    <li key={key} className="ml-4 list-disc">
      {body}
    </li>
  ) : (
    <p key={key} className={clean ? "" : "h-2"}>
      {body}
    </p>
  );
}

export function AskTrishul() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "Metallurgical desk here — ask about grade selection, ASTM/ASME/NACE specifications, dimensions, weight calculations, or export documentation.",
    },
  ]);
  const ask = useServerFn(askAssistant);
  const scrollRef = useRef<HTMLDivElement>(null);
  const busyRef = useRef(false);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  const send = async (text: string, options?: { isRetry?: boolean }) => {
    const question = text.trim();
    if (!question || busyRef.current) return;

    busyRef.current = true;
    const baseMessages = options?.isRetry
      ? messages.filter((m, idx) => !(idx === messages.length - 1 && m.isError))
      : [...messages, { role: "user" as const, content: question }];

    setMessages(baseMessages);
    if (!options?.isRetry) setInput("");
    setBusy(true);

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    try {
      const historyPayload = baseMessages
        .filter((m, i) => !(i === 0 && m.role === "assistant") && !m.isError)
        .slice(-14)
        .map(({ role, content }) => ({ role, content }));

      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error("REQUEST_TIMEOUT"));
        }, REQUEST_TIMEOUT_MS);
      });

      const res = await Promise.race([
        ask({ data: { messages: historyPayload } }),
        timeoutPromise,
      ]);

      if (!res || typeof res.reply !== "string" || !res.reply.trim()) {
        throw new Error("EMPTY_ASSISTANT_RESPONSE");
      }

      setMessages([
        ...baseMessages,
        {
          role: "assistant",
          content: res.reply,
          ...(res.sources ? { sources: res.sources } : {}),
        },
      ]);
    } catch (err: any) {
      console.error("[AskTrishul Error]:", err);
      const rawMsg = typeof err?.message === "string" ? err.message : "";
      let friendly =
        "Could not reach our metallurgical desk just now. Please retry, or reach us at /rfq or export@trishulmetal.com.";
      if (rawMsg === "REQUEST_TIMEOUT") {
        friendly =
          "The request timed out before a response arrived. Please retry your question, or contact our team on /rfq.";
      } else if (rawMsg && rawMsg !== "EMPTY_ASSISTANT_RESPONSE" && !rawMsg.includes("Seroval")) {
        friendly = rawMsg;
      }

      setMessages([
        ...baseMessages,
        {
          role: "assistant",
          content: friendly,
          isError: true,
          retryQuestion: question,
        },
      ]);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-sm bg-primary px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-primary-foreground shadow-[var(--shadow-gold)] transition-opacity hover:opacity-90 sm:bottom-5 sm:right-5"
          aria-label="Open the metallurgical assistant"
        >
          <span aria-hidden className="font-mono">◈</span>
          Ask a metallurgist
        </button>
      ) : (
        <div className="fixed bottom-0 right-0 z-40 flex h-[min(78vh,640px)] w-full flex-col border border-border bg-card shadow-xl sm:bottom-5 sm:right-5 sm:w-[420px] sm:rounded-md">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div>
              <p className="font-display text-sm font-semibold">Metallurgical assistant</p>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Grades · standards · weight &amp; specs
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-sm border border-border px-2 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground"
            >
              Close
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`rounded-md px-3 py-2 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "ml-8 border border-primary/40 bg-primary/10 text-foreground"
                    : m.isError
                      ? "mr-4 border border-destructive/40 bg-destructive/10 text-foreground"
                      : "mr-4 border border-border bg-background text-muted-foreground"
                }`}
              >
                {m.content.split("\n").map((l, j) => renderLine(l, j))}
                {m.isError && m.retryQuestion ? (
                  <div className="mt-2 flex items-center gap-2 border-t border-destructive/30 pt-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void send(m.retryQuestion!, { isRetry: true })}
                      className="rounded-sm border border-primary/40 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/20 disabled:opacity-40"
                    >
                      Retry question
                    </button>
                  </div>
                ) : null}
                {m.role === "assistant" && m.sources && m.sources.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5 border-t border-border/60 pt-2">
                    {m.sources.map((s) => (
                      <Link
                        key={s.to}
                        to={s.to}
                        className="rounded-sm border border-primary/30 bg-primary/5 px-2 py-0.5 text-[11px] text-primary hover:bg-primary/15"
                      >
                        {s.label} →
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
            {busy ? (
              <p className="mr-4 rounded-md border border-border bg-background px-3 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                Checking catalogue &amp; specs…
              </p>
            ) : null}
            {messages.length === 1 ? (
              <div className="space-y-2 pt-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void send(s)}
                    className="block w-full rounded-sm border border-border px-3 py-2 text-left text-xs leading-relaxed text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
                  >
                    {s}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
            className="border-t border-border p-3"
          >
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Grade, standard, size or service condition…"
                className="flex-1 rounded-sm border border-border bg-background px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="rounded-sm bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-40"
              >
                Ask
              </button>
            </div>
            <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Guidance only — binding compliance is confirmed on the quotation
            </p>
          </form>
        </div>
      )}
    </>
  );
}
