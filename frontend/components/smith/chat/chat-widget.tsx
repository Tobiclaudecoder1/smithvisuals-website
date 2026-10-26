"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { ChatAnswer, ChatContact, ChatTopic } from "@/lib/site/chat-knowledge";
import { cn } from "@/lib/utils";
import { ArrowIcon, ChatIcon, CloseIcon, MailIcon, PhoneIcon, SendIcon, WhatsappIcon } from "./chat-icons";

// ---------------------------------------------------------------------------
// Chat-Widget (Client). Zwei Ebenen:
//   1. geführte Schnellantworten aus den Seiteninhalten — immer verfügbar
//   2. Freitext mit KI-Antwort über /api/public/chat — nur wenn `aiEnabled`
// Der Verlauf lebt ausschließlich im Speicher dieses Tabs (kein localStorage).
// ---------------------------------------------------------------------------

/** Muss zu MAX_USER_CHARS in app/api/public/chat/route.ts passen. */
const MAX_INPUT = 500;
/** Vorheriger KI-Verlauf, der mitgeschickt wird (Paare). Route erlaubt max. 8 Nachrichten. */
const HISTORY_MESSAGES = 6;

type Message =
  | { id: string; role: "assistant"; kind: "answer"; answer: ChatAnswer }
  | { id: string; role: "assistant"; kind: "text"; text: string; error?: boolean }
  | { id: string; role: "user"; text: string };

type AiTurn = { role: "user" | "assistant"; content: string };

let counter = 0;
const nextId = () => `m${++counter}`;

const isExternal = (href: string) => /^(https?:|mailto:|tel:)/.test(href);

function SmartLink({
  href,
  className,
  children,
  onNavigate,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
  onNavigate?: () => void;
}) {
  if (isExternal(href)) {
    return (
      <a
        href={href}
        className={className}
        target={href.startsWith("http") ? "_blank" : undefined}
        rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} onClick={onNavigate}>
      {children}
    </Link>
  );
}

function AnswerView({ answer, onNavigate }: { answer: ChatAnswer; onNavigate: () => void }) {
  const ListTag = answer.ordered ? "ol" : "ul";
  return (
    <div className="space-y-3">
      {answer.text ? <p className="text-[0.95rem] leading-relaxed text-sv-paper/90">{answer.text}</p> : null}
      {answer.items?.length ? (
        <ListTag className="divide-y divide-sv-line border-y border-sv-line">
          {answer.items.map((item, i) => {
            const body = (
              <>
                {answer.ordered ? (
                  <span className="w-5 shrink-0 pt-px text-xs font-semibold tabular-nums text-sv-red-bright">{i + 1}</span>
                ) : null}
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-sv-paper">{item.label}</span>
                  {item.detail ? <span className="mt-0.5 block text-[0.82rem] leading-snug text-sv-dim">{item.detail}</span> : null}
                </span>
                {item.href ? (
                  <ArrowIcon className="mt-0.5 size-4 shrink-0 text-sv-dim transition-[color,translate] duration-300 group-hover/item:translate-x-0.5 group-hover/item:text-sv-red-bright" />
                ) : null}
              </>
            );
            return (
              <li key={`${item.label}-${i}`}>
                {item.href ? (
                  <SmartLink
                    href={item.href}
                    onNavigate={onNavigate}
                    className="group/item flex gap-3 py-2.5 outline-none focus-visible:bg-sv-paper/5"
                  >
                    {body}
                  </SmartLink>
                ) : (
                  <div className="flex gap-3 py-2.5">{body}</div>
                )}
              </li>
            );
          })}
        </ListTag>
      ) : null}
      {answer.link ? (
        <SmartLink
          href={answer.link.href}
          onNavigate={onNavigate}
          className="inline-flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-sv-red-bright underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {answer.link.label}
          <ArrowIcon className="size-3.5" />
        </SmartLink>
      ) : null}
    </div>
  );
}

export default function ChatWidget({
  topics,
  contact,
  aiEnabled,
}: {
  topics: ChatTopic[];
  contact: ChatContact;
  aiEnabled: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [asked, setAsked] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const aiHistory = useRef<AiTurn[]>([]);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const inputId = useId();
  const panelId = useId();

  const close = useCallback(() => {
    setOpen(false);
    // Fokus zurück an den Auslöser, damit Tastatur-Nutzer nicht im Nichts landen.
    requestAnimationFrame(() => launcherRef.current?.focus());
  }, []);

  // Escape schließt; beim Öffnen Fokus ins Panel.
  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  // Auf dem Handy ist das Panel ein Vollbild-Sheet: Seite dahinter nicht scrollen.
  useEffect(() => {
    if (!open || !window.matchMedia("(max-width: 639px)").matches) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = prev;
    };
  }, [open]);

  // Neue Nachricht → ans Ende scrollen.
  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    log.scrollTo({ top: log.scrollHeight, behavior: reduceMotion ? "auto" : "smooth" });
  }, [messages, pending, reduceMotion]);

  const ask = (topic: ChatTopic) => {
    setAsked((prev) => (prev.includes(topic.id) ? prev : [...prev, topic.id]));
    setMessages((prev) => [
      ...prev,
      { id: nextId(), role: "user", text: topic.question },
      { id: nextId(), role: "assistant", kind: "answer", answer: topic.answer },
    ]);
  };

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || pending || text.length > MAX_INPUT) return;

    setInput("");
    setMessages((prev) => [...prev, { id: nextId(), role: "user", text }]);
    setPending(true);

    const history = aiHistory.current.slice(-HISTORY_MESSAGES);
    const payload: AiTurn[] = [...history, { role: "user", content: text }];

    try {
      const res = await fetch("/api/public/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: payload }),
      });
      const json = (await res.json().catch(() => null)) as
        | { ok?: boolean; data?: { reply?: string }; error?: string }
        | null;
      const reply = json?.ok ? json.data?.reply?.trim() : "";
      if (!res.ok || !reply) {
        const msg =
          res.status === 429 && json?.error
            ? `${json.error} Schneller geht's direkt per WhatsApp oder Telefon.`
            : "Das hat gerade nicht geklappt. Schreib Toby direkt per WhatsApp oder über das Kontaktformular.";
        setMessages((prev) => [...prev, { id: nextId(), role: "assistant", kind: "text", text: msg, error: true }]);
        return;
      }
      aiHistory.current = [...payload, { role: "assistant", content: reply.slice(0, 1200) }];
      setMessages((prev) => [...prev, { id: nextId(), role: "assistant", kind: "text", text: reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId(),
          role: "assistant",
          kind: "text",
          text: "Keine Verbindung. Schreib Toby direkt per WhatsApp oder über das Kontaktformular.",
          error: true,
        },
      ]);
    } finally {
      setPending(false);
    }
  };

  const remaining = topics.filter((t) => !asked.includes(t.id));
  const enter = reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 };
  const handoff =
    "flex items-center justify-center gap-2 py-3.5 text-[0.7rem] font-semibold uppercase tracking-[0.18em] transition-colors duration-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sv-red-bright";

  return (
    <>
      {/* Auslöser bleibt montiert, damit der Fokus nach dem Schließen zurückfinden kann. */}
      <motion.button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-hidden={open}
        tabIndex={open ? -1 : 0}
        initial={false}
        animate={open ? (reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }) : { opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className={cn(
          "group fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex h-13 items-center gap-2.5 bg-sv-red px-4 text-white",
          "shadow-[0_10px_30px_-8px_rgb(0_0_0/0.7)] transition-colors duration-300 hover:bg-sv-red-bright",
          "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sv-red-bright sm:right-6 sm:bottom-6",
          open && "pointer-events-none",
        )}
      >
        <ChatIcon className="size-5.5" />
        <span className="text-[0.72rem] font-semibold uppercase tracking-[0.2em]">Fragen?</span>
      </motion.button>

      <AnimatePresence>
        {open ? (
          <motion.div
            key="panel"
            id={panelId}
            ref={panelRef}
            role="dialog"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.97, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98, filter: "blur(4px)" }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: "bottom right" }}
            className={cn(
              "fixed inset-0 z-[60] flex flex-col bg-sv-ink text-sv-paper outline-none",
              "sm:inset-auto sm:right-6 sm:bottom-6 sm:h-[min(640px,calc(100dvh-8rem))] sm:w-[400px] sm:border sm:border-sv-line",
              "sm:shadow-[0_30px_80px_-20px_rgb(0_0_0/0.9)]",
            )}
          >
            <header className="flex items-start justify-between gap-4 border-b border-sv-line px-5 pt-[max(1.1rem,env(safe-area-inset-top))] pb-4">
              <div>
                <h2 id={titleId} className="text-[2rem] leading-none text-sv-paper">
                  Kurz gefragt
                </h2>
                <p className="mt-1.5 text-[0.82rem] text-sv-dim">Antworten zu Paketen, Ablauf und Projekten.</p>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Chat schließen"
                className="-mr-2 flex size-10 shrink-0 items-center justify-center text-sv-dim transition-colors hover:text-sv-paper focus-visible:outline-2 focus-visible:outline-sv-red-bright"
              >
                <CloseIcon className="size-5" />
              </button>
            </header>

            <div
              ref={logRef}
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              className="flex-1 [scrollbar-color:rgb(242_239_234/0.2)_transparent] [scrollbar-width:thin] space-y-5 overflow-y-auto overscroll-contain px-5 py-5"
            >
              <p className="text-[0.95rem] leading-relaxed text-sv-paper/90">
                Hi! Ich beantworte die häufigsten Fragen zu Smith Visuals.{" "}
                {aiEnabled ? "Wähl ein Thema oder stell deine eigene Frage." : "Wähl ein Thema."} Für ein Angebot schreibst du
                Toby am besten direkt.
              </p>

              {messages.map((m) => (
                <motion.div
                  key={m.id}
                  initial={enter}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className={m.role === "user" ? "flex justify-end" : undefined}
                >
                  {m.role === "user" ? (
                    <p className="max-w-[85%] bg-sv-paper/[0.07] px-4 py-2.5 text-[0.92rem] leading-snug whitespace-pre-line text-sv-paper">
                      <span className="sr-only">Du: </span>
                      {m.text}
                    </p>
                  ) : m.kind === "answer" ? (
                    <AnswerView answer={m.answer} onNavigate={close} />
                  ) : (
                    <p
                      className={cn(
                        "text-[0.95rem] leading-relaxed whitespace-pre-line",
                        m.error ? "text-sv-red-bright" : "text-sv-paper/90",
                      )}
                    >
                      {m.text}
                    </p>
                  )}
                </motion.div>
              ))}

              {pending ? (
                <p className="flex items-center gap-2 text-[0.82rem] text-sv-dim" role="status">
                  <span className="flex gap-1" aria-hidden>
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="size-1.5 animate-pulse bg-sv-red-bright"
                        style={{ animationDelay: `${i * 160}ms` }}
                      />
                    ))}
                  </span>
                  Antwort wird geschrieben …
                </p>
              ) : null}

              {remaining.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {remaining.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => ask(t)}
                      disabled={pending}
                      className={cn(
                        "border border-sv-paper/20 px-3 py-2 text-left text-[0.84rem] leading-tight text-sv-paper transition-colors duration-200",
                        "hover:border-sv-red-bright hover:text-white focus-visible:border-sv-red-bright focus-visible:outline-none",
                        "disabled:cursor-not-allowed disabled:opacity-50",
                      )}
                    >
                      {t.question}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {aiEnabled ? (
              <form onSubmit={send} className="border-t border-sv-line px-5 pt-3 pb-3">
                <label htmlFor={inputId} className="sr-only">
                  Deine Frage
                </label>
                <div className="flex items-stretch border border-sv-paper/20 focus-within:border-sv-paper/60">
                  <input
                    id={inputId}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    maxLength={MAX_INPUT}
                    autoComplete="off"
                    enterKeyHint="send"
                    placeholder="Eigene Frage stellen …"
                    className="min-w-0 flex-1 bg-transparent px-3.5 py-3 text-[0.92rem] text-sv-paper caret-sv-red-bright outline-none placeholder:text-sv-paper/50"
                  />
                  <button
                    type="submit"
                    disabled={pending || !input.trim()}
                    aria-label="Frage senden"
                    className="flex w-12 items-center justify-center bg-sv-red text-white transition-colors hover:bg-sv-red-bright focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white disabled:bg-sv-paper/10 disabled:text-sv-paper/40"
                  >
                    <SendIcon className="size-5" />
                  </button>
                </div>
                <p className="mt-2 text-[0.7rem] leading-snug text-sv-paper/55">
                  Freitext-Antworten erstellt eine KI und können Fehler enthalten. Chatverläufe werden nicht gespeichert.
                  {input.length > MAX_INPUT - 80 ? ` · ${MAX_INPUT - input.length} Zeichen übrig` : ""}
                </p>
              </form>
            ) : null}

            <nav
              aria-label="Direkt Kontakt aufnehmen"
              className="grid grid-cols-3 border-t border-sv-line pb-[env(safe-area-inset-bottom)]"
            >
              <a
                href={contact.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(handoff, "bg-sv-red text-white hover:bg-sv-red-bright")}
              >
                <WhatsappIcon className="size-4" />
                WhatsApp
              </a>
              <a href={contact.phoneHref} className={cn(handoff, "border-l border-sv-line text-sv-paper hover:bg-sv-paper/5")}>
                <PhoneIcon className="size-4" />
                Anrufen
              </a>
              <Link
                href="/kontakt"
                onClick={close}
                className={cn(handoff, "border-l border-sv-line text-sv-paper hover:bg-sv-paper/5")}
              >
                <MailIcon className="size-4" />
                Anfrage
              </Link>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
