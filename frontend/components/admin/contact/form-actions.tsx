"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function FormToggleButton({
  formKey,
  isActive,
}: {
  formKey: string;
  isActive: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    setBusy(true);
    try {
      await fetch(`/api/admin/contact/forms/${encodeURIComponent(formKey)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !isActive }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
        isActive
          ? "bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/40 dark:text-green-400"
          : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400"
      }`}
      title={isActive ? "Klick zum Deaktivieren" : "Klick zum Aktivieren"}
    >
      {busy ? "..." : isActive ? "aktiv" : "inaktiv"}
    </button>
  );
}

export function FormDeleteButton({ formKey }: { formKey: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleDelete = async () => {
    setBusy(true);
    try {
      await fetch(`/api/admin/contact/forms/${encodeURIComponent(formKey)}`, {
        method: "DELETE",
      });
      router.refresh();
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  if (confirming) {
    return (
      <span className="flex items-center gap-1">
        <button
          type="button"
          onClick={handleDelete}
          disabled={busy}
          className="rounded bg-red-600 px-2 py-0.5 text-xs text-white hover:bg-red-700"
        >
          {busy ? "..." : "Ja, löschen"}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded px-2 py-0.5 text-xs text-muted-foreground hover:text-foreground"
        >
          Abbrechen
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className="text-xs text-red-500 hover:text-red-400"
    >
      Löschen
    </button>
  );
}
