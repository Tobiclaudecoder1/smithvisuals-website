/* eslint-disable @next/next/no-img-element */

"use client";

import { Button } from "@/components/ui/button";
import RequestPayloadPanel from "@/components/contact/request-payload-panel";
import {
  CONTACT_STATUS_LABELS,
  type ContactMessageAttachment,
  type ContactRequestMessageRow,
  type ContactRequestRow,
  type ContactRequestStatus,
} from "@/lib/contact/types";
import { normalizeMessageAttachments } from "@/lib/contact/utils";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

type ContactRequestAdminPanelProps = {
  request: ContactRequestRow;
  messages: ContactRequestMessageRow[];
};

export default function ContactRequestAdminPanel({
  request,
  messages,
}: ContactRequestAdminPanelProps) {
  const router = useRouter();
  const [status, setStatus] = useState<ContactRequestStatus>(request.status);
  const [reply, setReply] = useState("");
  const [pendingAttachments, setPendingAttachments] = useState<ContactMessageAttachment[]>(
    [],
  );
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [internal, setInternal] = useState(false);
  const [isSavingStatus, setIsSavingStatus] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localMessages, setLocalMessages] = useState(messages);

  const statusOptions = useMemo(
    () =>
      Object.entries(CONTACT_STATUS_LABELS) as Array<
        [ContactRequestStatus, string]
      >,
    [],
  );

  const formatFileSize = (size: number) => {
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${Math.round(size / 102.4) / 10} KB`;
    return `${Math.round(size / 104857.6) / 10} MB`;
  };

  const isImageAttachment = (attachment: ContactMessageAttachment) =>
    attachment.mimeType.toLowerCase().startsWith("image/");

  const removePendingAttachment = (path: string) => {
    setPendingAttachments((prev) => prev.filter((attachment) => attachment.path !== path));
  };

  const uploadAttachments = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setUploadError(null);
    setError(null);
    setIsUploadingAttachment(true);
    try {
      const fileArray = Array.from(files);
      const uploaded: ContactMessageAttachment[] = [];

      for (const file of fileArray) {
        const body = new FormData();
        body.set("file", file);

        const response = await fetch(
          `/api/admin/contact/requests/${request.request_id}/upload`,
          {
            method: "POST",
            body,
          },
        );

        const result = (await response.json()) as {
          ok?: boolean;
          error?: string;
          attachment?: ContactMessageAttachment;
        };

        if (!response.ok || !result.ok || !result.attachment) {
          throw new Error(result.error ?? `${file.name} konnte nicht hochgeladen werden.`);
        }

        uploaded.push(result.attachment);
      }

      setPendingAttachments((prev) => [...prev, ...uploaded]);
    } catch (attachmentError) {
      setUploadError(
        attachmentError instanceof Error
          ? attachmentError.message
          : "Anhang konnte nicht hochgeladen werden.",
      );
    } finally {
      setIsUploadingAttachment(false);
    }
  };

  const updateStatus = async () => {
    setError(null);
    setIsSavingStatus(true);
    try {
      const response = await fetch(`/api/admin/contact/requests/${request.request_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const result = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) {
        throw new Error(result.error ?? "Status konnte nicht aktualisiert werden.");
      }

      router.refresh();
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Status konnte nicht aktualisiert werden.",
      );
    } finally {
      setIsSavingStatus(false);
    }
  };

  const sendReply = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const message = reply.trim();
    if (!message && pendingAttachments.length === 0) {
      setError("Bitte Nachricht eingeben oder Datei anhängen.");
      return;
    }

    if (isUploadingAttachment) {
      setError("Bitte warten, bis alle Anhänge hochgeladen sind.");
      return;
    }

    setIsSending(true);
    try {
      const response = await fetch(`/api/admin/contact/requests/${request.request_id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          isInternal: internal,
          attachments: pendingAttachments,
        }),
      });

      const result = (await response.json()) as {
        ok?: boolean;
        error?: string;
        message?: ContactRequestMessageRow;
      };

      if (!response.ok || !result.ok || !result.message) {
        throw new Error(result.error ?? "Antwort konnte nicht gesendet werden.");
      }

      setLocalMessages((prev) => [...prev, result.message as ContactRequestMessageRow]);
      setReply("");
      setPendingAttachments([]);
      setUploadError(null);
      setInternal(false);
      router.refresh();
    } catch (sendError) {
      setError(
        sendError instanceof Error
          ? sendError.message
          : "Antwort konnte nicht gesendet werden.",
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
            Contact Request
          </p>
          <h1 className="mt-1 text-2xl font-semibold">{request.subject ?? request.form_key}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ticket-ID: <span className="font-mono">{request.request_id}</span>
          </p>
        </div>
      </div>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="space-y-4 rounded-md border border-border bg-card p-5">
          <h2 className="text-lg font-semibold">Verlauf</h2>
          <div className="space-y-3">
            {localMessages.map((message) => (
              <div
                key={message.id}
                className="rounded-lg border border-border/60 bg-background px-3 py-2"
              >
                <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {message.sender_type === "admin"
                      ? "Admin"
                      : message.sender_type === "system"
                        ? "System"
                        : "User"}
                    {message.is_internal ? " (intern)" : ""}
                  </span>
                  <span>{new Date(message.created_at).toLocaleString("de-DE")}</span>
                </div>
                <p className="whitespace-pre-wrap text-sm">{message.message}</p>
                {normalizeMessageAttachments(message.meta?.attachments).length > 0 ? (
                  <div className="mt-2 space-y-1.5">
                    {normalizeMessageAttachments(message.meta?.attachments).map((attachment) => (
                      <div key={attachment.path} className="rounded-md border border-border/70 bg-background p-2">
                        {isImageAttachment(attachment) ? (
                          <a href={attachment.publicUrl} target="_blank" rel="noreferrer">
                            <img
                              src={attachment.publicUrl}
                              alt={attachment.fileName}
                              className="mb-2 max-h-56 w-full rounded object-contain"
                            />
                          </a>
                        ) : null}
                        <a
                          href={attachment.publicUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs hover:underline"
                        >
                          <span className="font-medium">{attachment.fileName}</span>
                          <span className="ml-1 text-muted-foreground">
                            ({attachment.mimeType}, {formatFileSize(attachment.size)})
                          </span>
                        </a>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <RequestPayloadPanel payload={request.payload} title="Kontaktformular Payload" />

          <div className="rounded-md border border-border bg-card p-5">
            <h2 className="text-lg font-semibold">Status</h2>
            <div className="mt-3 flex items-center gap-2">
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as ContactRequestStatus)}
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                {statusOptions.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <Button onClick={updateStatus} disabled={isSavingStatus}>
                {isSavingStatus ? "Speichern..." : "Save"}
              </Button>
            </div>
          </div>

          <form className="space-y-3 rounded-md border border-border bg-card p-5" onSubmit={sendReply}>
            <h2 className="text-lg font-semibold">Antwort senden</h2>
            <textarea
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              className="min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
              placeholder="Antwort an den Kunden..."
            />
            <div className="rounded-md border border-border/70 bg-background/40 p-2">
              <label className="inline-flex cursor-pointer rounded-md border border-border px-3 py-1.5 text-xs">
                {isUploadingAttachment ? "Lade hoch..." : "Datei anhängen"}
                <input
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    void uploadAttachments(event.target.files);
                    event.currentTarget.value = "";
                  }}
                />
              </label>

              {pendingAttachments.length > 0 ? (
                <div className="mt-2 space-y-1.5">
                  {pendingAttachments.map((attachment) => (
                    <div
                      key={attachment.path}
                      className="rounded border border-border px-2 py-1 text-xs"
                    >
                      {isImageAttachment(attachment) ? (
                        <img
                          src={attachment.publicUrl}
                          alt={attachment.fileName}
                          className="mb-2 max-h-44 w-full rounded object-contain"
                        />
                      ) : null}
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate">
                          {attachment.fileName} ({formatFileSize(attachment.size)})
                        </span>
                        <button
                          type="button"
                          className="rounded border border-border px-2 py-0.5 hover:bg-accent"
                          onClick={() => removePendingAttachment(attachment.path)}
                        >
                          Entfernen
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={internal}
                onChange={(event) => setInternal(event.target.checked)}
              />
              Interne Notiz (nicht im Kundenverlauf sichtbar)
            </label>
            {uploadError ? <p className="text-sm text-red-500">{uploadError}</p> : null}
            {error ? <p className="text-sm text-red-500">{error}</p> : null}
            <Button type="submit" disabled={isSending || isUploadingAttachment}>
              {isSending ? "Sende..." : "Nachricht senden"}
            </Button>
          </form>
        </div>
      </section>
    </main>
  );
}
