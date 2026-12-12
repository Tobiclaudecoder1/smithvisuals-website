"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { KontaktForm } from "@/lib/site/home/kontakt";
import { MailSmallIcon, PhoneIcon, TopicIcon, WhatsappIcon } from "./kontakt-icons";

// Port von js/kontakt.js als React-Formular: drei Schritte (Thema, Eckdaten,
// Kontaktweg), Vorauswahl über ?anfrage=… und [data-select-inquiry]-Buttons,
// Versand an die Formularvorlage `form.formKey` über /api/public/contact/submit.

type Pref = "E-Mail" | "Anruf" | "WhatsApp";
type Feedback = { state: "error" | "success"; text: string; mailto?: string } | null;

const STEPS = 3;

export function KontaktFormBlock({
  form: f,
  contact,
}: {
  form: KontaktForm;
  contact: { email: string; whatsappHref: string; phone: string };
}) {
  const [step, setStep] = useState(1);
  const [back, setBack] = useState(false);
  const [inquiry, setInquiry] = useState("");
  const [budget, setBudget] = useState(f.budgetOptions[0] ?? "");
  const [source, setSource] = useState("");
  const [message, setMessage] = useState("");
  const [pref, setPref] = useState<Pref>("E-Mail");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dsgvo, setDsgvo] = useState(false);
  const [bot, setBot] = useState(false);
  const [validated, setValidated] = useState(false);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [done, setDone] = useState<{ firstName: string; pref: Pref } | null>(null);

  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const legendRefs = useRef<Array<HTMLLegendElement | null>>([]);
  const nameRef = useRef<HTMLInputElement>(null);
  const focusAfterStep = useRef(false);
  // Aktueller Schritt für Timer-Callbacks (wird in go() mitgeführt).
  const stepRef = useRef(1);

  const reduce = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const go = useCallback((n: number, opts: { noScroll?: boolean; focus?: boolean } = {}) => {
    const next = Math.max(1, Math.min(STEPS, n));
    setBack(next < stepRef.current);
    stepRef.current = next;
    setStep(next);
    setFeedback(null);
    focusAfterStep.current = opts.focus !== false;
    const el = formRef.current;
    if (el && !opts.noScroll) {
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.top > window.innerHeight * 0.6) el.scrollIntoView({ behavior: reduce() ? "auto" : "smooth", block: "start" });
    }
  }, []);

  // Fokus nach Schrittwechsel: Schritt 3 aufs Namensfeld, sonst auf die Frage.
  useEffect(() => {
    if (!focusAfterStep.current) return;
    focusAfterStep.current = false;
    if (step === 3) {
      const t = window.setTimeout(() => nameRef.current?.focus({ preventScroll: true }), 350);
      return () => window.clearTimeout(t);
    }
    legendRefs.current[step - 1]?.focus({ preventScroll: true });
  }, [step]);

  const preselect = useCallback(
    (value: string | null, paketLabel: string | null, jump: boolean) => {
      if (!value || !f.topics.some((t) => t.value === value)) return;
      setInquiry(value);
      if (paketLabel) setMessage((m) => (m.trim() ? m : `Ich interessiere mich für das Paket „${paketLabel}“.`));
      if (jump) go(2, { noScroll: true, focus: false });
    },
    [f.topics, go],
  );

  // Vorauswahl aus der URL und über Buttons irgendwo auf der Seite.
  useEffect(() => {
    // Nach dem ersten Paint, damit Server- und Client-Markup gleich starten.
    const initial = window.setTimeout(() => {
      const anfrage = new URLSearchParams(window.location.search).get("anfrage");
      if (anfrage) preselect(anfrage, null, true);
      else if (/^\/events(\/|$)/.test(window.location.pathname)) preselect("Event", null, false);
    }, 0);

    const onClick = (e: MouseEvent) => {
      const trigger = (e.target as Element | null)?.closest?.("[data-select-inquiry]");
      if (!trigger) return;
      preselect(trigger.getAttribute("data-select-inquiry"), trigger.getAttribute("data-paket-label"), true);
    };
    document.addEventListener("click", onClick);
    return () => {
      window.clearTimeout(initial);
      document.removeEventListener("click", onClick);
    };
  }, [preselect]);

  const topicTitle = f.topics.find((t) => t.value === inquiry)?.title || "Allgemeine Anfrage";
  const needPhone = pref === "Anruf" || pref === "WhatsApp";

  const chooseTopic = (value: string) => {
    setInquiry(value);
    window.setTimeout(() => {
      if (stepRef.current === 1) go(2);
    }, reduce() ? 0 : 260);
  };

  const mailtoUrl = () => {
    const body =
      `Name: ${name}\n` +
      (email ? `E-Mail: ${email}\n` : "") +
      (phone ? `Telefon: ${phone}\n` : "") +
      `Bevorzugter Kontakt: ${pref}\n` +
      `Art der Anfrage: ${topicTitle}\n` +
      `Budgetrahmen: ${budget || "Noch offen"}\n` +
      (source ? `Aufmerksam geworden über: ${source}\n` : "") +
      (message ? `\nNachricht:\n${message}\n` : "");
    return (
      `mailto:${contact.email}?subject=${encodeURIComponent(`Anfrage über die Website: ${topicTitle} (${name})`)}` +
      `&body=${encodeURIComponent(body)}`
    );
  };

  const reset = () => {
    stepRef.current = 1;
    setStep(1);
    setBack(false);
    setInquiry("");
    setBudget(f.budgetOptions[0] ?? "");
    setSource("");
    setMessage("");
    setPref("E-Mail");
    setName("");
    setEmail("");
    setPhone("");
    setDsgvo(false);
    setBot(false);
    setValidated(false);
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending) return;
    if (!inquiry) {
      go(1);
      setFeedback({ state: "error", text: "Bitte wählen Sie zuerst aus, worum es geht." });
      return;
    }
    if (step !== 3) {
      go(3);
      return;
    }
    const el = formRef.current;
    if (el && !el.checkValidity()) {
      setValidated(true);
      el.reportValidity();
      const emailInvalid = !el.querySelector<HTMLInputElement>("#kontakt-email")?.validity.valid;
      const missing = !name.trim()
        ? "Ihren Namen"
        : needPhone && !phone.trim()
          ? "Ihre Telefonnummer"
          : emailInvalid
            ? "eine gültige E-Mail-Adresse"
            : null;
      setFeedback({ state: "error", text: missing ? `Bitte ergänzen Sie noch ${missing}.` : "Bitte bestätigen Sie noch die Datenschutzerklärung." });
      return;
    }
    setFeedback(null);

    const finish = () => {
      setDone({ firstName: name.trim().split(/\s+/)[0] ?? "", pref });
      reset();
    };
    // Spam-Schutz: Bots füllen das unsichtbare Feld aus; still „erfolgreich“.
    if (bot) {
      finish();
      return;
    }

    const lines = [
      `Art der Anfrage: ${topicTitle}`,
      `Budgetrahmen: ${budget || "Noch offen"}`,
      source ? `Aufmerksam geworden über: ${source}` : "",
      `Bevorzugter Kontakt: ${pref}`,
      message.trim() ? `\n${message.trim()}` : "",
    ].filter(Boolean);

    setSending(true);
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch("/api/public/contact/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          key: f.formKey,
          values: {
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            subject: `Anfrage: ${topicTitle} (bitte per ${pref})`,
            message: lines.join("\n"),
            datenschutz: "ja",
          },
        }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (!res.ok || !json?.ok) throw new Error("Versand fehlgeschlagen");
      finish();
    } catch {
      setFeedback({ state: "error", text: "Das hat gerade gehakt. Schreiben Sie mir direkt:", mailto: mailtoUrl() });
    } finally {
      window.clearTimeout(timer);
      setSending(false);
    }
  };

  // Danke-Meldung einblenden und in den Blick holen.
  useEffect(() => {
    if (!done) return;
    const s = successRef.current;
    if (!s) return;
    s.focus({ preventScroll: true });
    const r = s.getBoundingClientRect();
    if (r.top < 80 || r.bottom > window.innerHeight) s.scrollIntoView({ behavior: reduce() ? "auto" : "smooth", block: "center" });
  }, [done]);

  const stepCls = (n: number) => ["kf-step", step === n ? "is-active" : "", step === n && back ? "is-back" : ""].filter(Boolean).join(" ");

  const emailField = (
    <div className="kontakt__field" key="email">
      <label htmlFor="kontakt-email">
        E-Mail<span>*</span>
      </label>
      <input
        className="kontakt__input"
        type="email"
        id="kontakt-email"
        name="email"
        placeholder="Ihre E-Mail-Adresse"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
    </div>
  );
  const phoneField = (
    <div className="kontakt__field" key="phone">
      <label htmlFor="kontakt-phone">
        Telefon<span>{needPhone ? "*" : " (optional)"}</span>
      </label>
      <input
        className="kontakt__input"
        type="tel"
        id="kontakt-phone"
        name="phone"
        placeholder={pref === "WhatsApp" ? "Ihre WhatsApp-Nummer" : pref === "Anruf" ? "Unter welcher Nummer erreiche ich Sie?" : "+49 176 ..."}
        autoComplete="tel"
        required={needPhone}
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
      />
    </div>
  );

  const successText = done?.pref === "Anruf" ? f.successCall : done?.pref === "WhatsApp" ? f.successWhatsapp : f.successEmail;

  return (
    <>
      <form
        ref={formRef}
        className={["kontakt__form", "kf", "is-stepped", validated ? "was-validated" : ""].filter(Boolean).join(" ")}
        noValidate
        hidden={!!done}
        onSubmit={onSubmit}
      >
        <div className="kf-progress" aria-hidden="true">
          <div className="kf-progress__bar">
            <i style={{ width: `${(step / STEPS) * 100}%` }} />
          </div>
          <p className="kf-progress__label">
            Schritt <b>{step}</b> von {STEPS}
          </p>
        </div>

        <fieldset className={stepCls(1)}>
          <legend className="kf-step__title" tabIndex={-1} ref={(el) => { legendRefs.current[0] = el; }}>
            {f.step1Title}
          </legend>
          {f.step1Hint ? <p className="kf-step__hint">{f.step1Hint}</p> : null}
          <div className="kf-topics">
            {f.topics.map((t) => (
              <label className="kf-topic" key={t.value + t.title} onClick={() => inquiry === t.value && chooseTopic(t.value)}>
                <input type="radio" name="inquiry" value={t.value} required checked={inquiry === t.value} onChange={() => chooseTopic(t.value)} />
                <span className="kf-topic__icon">
                  <TopicIcon name={t.icon} />
                </span>
                <span className="kf-topic__title">{t.title}</span>
                <span className="kf-topic__desc">{t.desc}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className={stepCls(2)}>
          <legend className="kf-step__title" tabIndex={-1} ref={(el) => { legendRefs.current[1] = el; }}>
            {f.step2Title}
          </legend>
          {f.step2Hint ? <p className="kf-step__hint">{f.step2Hint}</p> : null}
          {f.budgetOptions.length > 0 ? (
            <div className="kf-group">
              <p className="kf-group__label" id="kf-budget-label">
                {f.budgetLabel}
              </p>
              <div className="kf-chips" role="radiogroup" aria-labelledby="kf-budget-label">
                {f.budgetOptions.map((o) => (
                  <label className="kf-chip" key={o}>
                    <input type="radio" name="budget" value={o} checked={budget === o} onChange={() => setBudget(o)} />
                    <span>{o}</span>
                  </label>
                ))}
              </div>
            </div>
          ) : null}
          {f.sourceOptions.length > 0 ? (
            <div className="kf-group">
              <p className="kf-group__label" id="kf-source-label">
                {f.sourceLabel}
              </p>
              <div className="kf-chips" role="radiogroup" aria-labelledby="kf-source-label">
                {f.sourceOptions.map((o) => (
                  <label className="kf-chip" key={o}>
                    <input type="radio" name="source" value={o} checked={source === o} onChange={() => setSource(o)} />
                    <span>{o}</span>
                  </label>
                ))}
              </div>
            </div>
          ) : null}
          <div className="kontakt__field">
            <label htmlFor="kontakt-message">{f.messageLabel}</label>
            <textarea
              className="kontakt__input kontakt__textarea"
              id="kontakt-message"
              name="message"
              rows={3}
              placeholder={f.messagePlaceholder}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
          <div className="kf-nav">
            <button type="button" className="kf-back" onClick={() => go(step - 1)}>
              &larr; Zurück
            </button>
            <button type="button" className="kf-next" onClick={() => go(step + 1)}>
              Weiter
            </button>
          </div>
        </fieldset>

        <fieldset className={stepCls(3)}>
          <legend className="kf-step__title" tabIndex={-1} ref={(el) => { legendRefs.current[2] = el; }}>
            {f.step3Title}
          </legend>
          <p className="kf-step__summary">
            Ihre Anfrage:{" "}
            <b>{[topicTitle, budget && budget !== f.budgetOptions[0] ? budget : ""].filter(Boolean).join(" · ")}</b>
            <button type="button" onClick={() => go(1)}>
              ändern
            </button>
          </p>
          <div className="kf-channels" role="radiogroup" aria-label="Bevorzugter Kontaktweg">
            {(
              [
                ["E-Mail", <MailSmallIcon key="m" />],
                ["Anruf", <PhoneIcon key="p" />],
                ["WhatsApp", <WhatsappIcon key="w" />],
              ] as Array<[Pref, ReactNode]>
            ).map(([value, icon]) => (
              <label className="kf-channel" key={value}>
                <input type="radio" name="contact_pref" value={value} checked={pref === value} onChange={() => setPref(value)} />
                {icon}
                <span>{value}</span>
              </label>
            ))}
          </div>
          <div className="kontakt__field">
            <label htmlFor="kontakt-name">Name*</label>
            <input
              ref={nameRef}
              className="kontakt__input"
              type="text"
              id="kontakt-name"
              name="name"
              placeholder="Ihr Name"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          {/* Gewählter Kanal zuerst */}
          {needPhone ? [phoneField, emailField] : [emailField, phoneField]}

          {/* Spam-Schutz: unsichtbares Feld, das nur Bots ausfüllen */}
          <input
            type="checkbox"
            name="botcheck"
            className="kontakt__hp"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            checked={bot}
            onChange={(e) => setBot(e.target.checked)}
          />

          <div className="kontakt__field kontakt__field--checkbox">
            <input
              className="kontakt__checkbox"
              type="checkbox"
              id="kontakt-dsgvo"
              name="dsgvo"
              required
              checked={dsgvo}
              onChange={(e) => setDsgvo(e.target.checked)}
            />
            <label htmlFor="kontakt-dsgvo">
              Ich akzeptiere die{" "}
              <a href={f.privacyHref} target="_blank" rel="noopener noreferrer">
                Datenschutzerklärung
              </a>
              *
            </label>
          </div>

          <button className={["kontakt__submit", sending ? "is-loading" : ""].filter(Boolean).join(" ")} type="submit" disabled={sending}>
            <span className="kontakt__submit-label">{sending ? "Wird gesendet…" : f.submitLabel}</span>
            <span className="kontakt__spinner" aria-hidden="true" />
          </button>
          <div className="kf-nav kf-nav--end">
            <button type="button" className="kf-back" onClick={() => go(step - 1)}>
              &larr; Zurück
            </button>
            {f.note ? <span className="kontakt__note">{f.note}</span> : null}
          </div>
        </fieldset>

        <p className="kontakt__feedback" role="status" aria-live="polite" hidden={!feedback} data-state={feedback?.state}>
          {feedback?.text}
          {feedback?.mailto ? (
            <>
              {" "}
              <a href={feedback.mailto}>Anfrage per E-Mail senden</a>
              {contact.whatsappHref ? (
                <>
                  {" "}
                  oder per WhatsApp an <a href={contact.whatsappHref}>{contact.phone || "WhatsApp"}</a>.
                </>
              ) : null}
            </>
          ) : null}
        </p>
      </form>

      <div
        ref={successRef}
        className={["kontakt__success", done ? "is-in" : ""].filter(Boolean).join(" ")}
        role="status"
        aria-live="polite"
        tabIndex={-1}
        hidden={!done}
      >
        <span className="kontakt__success-icon" aria-hidden="true">
          <svg viewBox="0 0 52 52">
            <circle cx="26" cy="26" r="24" />
            <path d="M15 27l7 7 15-16" />
          </svg>
        </span>
        <h3 className="kontakt__success-title">
          Danke, <span>{done?.firstName ? `${done.firstName}, Ihre Anfrage` : "Ihre Anfrage"}</span> {f.successTitle}
        </h3>
        <p className="kontakt__success-text">{successText}</p>
        <button
          type="button"
          className="kontakt__success-again"
          onClick={() => {
            setDone(null);
            setFeedback(null);
            go(1, { noScroll: true });
          }}
        >
          {f.againLabel}
        </button>
      </div>
    </>
  );
}
