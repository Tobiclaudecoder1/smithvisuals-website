"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";

type DeletePageButtonProps = {
  slug: string;
  title: string;
  deleteAction: (formData: FormData) => Promise<void>;
};

export default function DeletePageButton({ slug, title, deleteAction }: DeletePageButtonProps) {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <div className="flex items-center gap-1">
        <span className="text-[10px] text-destructive">Löschen?</span>
        <form action={deleteAction}>
          <input type="hidden" name="slug" value={slug} />
          <button
            type="submit"
            className="rounded bg-destructive px-1.5 py-0.5 text-[10px] font-semibold text-destructive-foreground"
          >
            Ja
          </button>
        </form>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded border border-border px-1.5 py-0.5 text-[10px]"
        >
          Nein
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className="flex items-center gap-1 text-xs text-muted-foreground underline underline-offset-4 hover:text-destructive"
      title={`"${title}" löschen`}
    >
      <Trash2 className="h-3 w-3" />
      Delete
    </button>
  );
}
