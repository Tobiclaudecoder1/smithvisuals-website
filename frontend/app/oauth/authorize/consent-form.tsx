"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";

type Result = { redirectTo: string } | { error: string };

type Props = {
  clientName: string;
  redirectHost: string;
  userEmail: string;
  wantsWrite: boolean;
  hidden: Record<string, string>;
  approve: (fd: FormData) => Promise<Result>;
  deny: (fd: FormData) => Promise<Result>;
};

export default function ConsentForm(props: Props) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = (fd: FormData, action: Props["approve"]) =>
    start(async () => {
      setError(null);
      const res = await action(fd);
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setDone(true);
      window.location.assign(res.redirectTo);
    });

  return (
    <form
      action={(fd) => submit(fd, props.approve)}
      className="space-y-5"
    >
      {Object.entries(props.hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}

      <div>
        <h1 className="text-lg font-semibold">Zugriff freigeben</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{props.clientName}</span> möchte über die
          KI-Schnittstelle auf die Inhalte dieser Website zugreifen.
        </p>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted-foreground">Rücksprung</dt>
        <dd className="break-all font-mono text-xs leading-5">{props.redirectHost}</dd>
        <dt className="text-muted-foreground">Freigabe durch</dt>
        <dd className="break-all">{props.userEmail}</dd>
      </dl>

      <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        <li>Seiten, Blöcke und Felder lesen</li>
        {props.wantsWrite && <li>auf Wunsch: Texte ändern, Blöcke und Seiten anlegen, veröffentlichen</li>}
        <li>Jeder Aufruf wird protokolliert und ist unter „Schnittstellen“ einzeln zurücknehmbar.</li>
        <li>Die Verbindung lässt sich dort jederzeit sperren oder löschen.</li>
      </ul>

      {props.wantsWrite ? (
        <label className="flex items-start gap-2 rounded-md border border-border p-3 text-sm">
          <input type="checkbox" name="canWrite" defaultChecked className="mt-0.5 h-4 w-4" />
          <span>
            <span className="font-medium">darf schreiben</span>
            <span className="block text-muted-foreground">
              Aus lassen, wenn der Client nur lesen soll.
            </span>
          </span>
        </label>
      ) : (
        <p className="text-sm text-muted-foreground">Der Client fragt nur Lesezugriff an.</p>
      )}

      {error && (
        <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <Button type="submit" disabled={pending || done} className="flex-1">
          Erlauben
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending || done}
          className="flex-1"
          onClick={(e) => {
            const form = e.currentTarget.form;
            if (form) submit(new FormData(form), props.deny);
          }}
        >
          Ablehnen
        </Button>
      </div>
      {done && <p className="text-center text-xs text-muted-foreground">Weiterleitung zum Client …</p>}
    </form>
  );
}
