import { NextResponse } from "next/server";
import {
  CONTACT_ATTACHMENT_BUCKET,
  createThreadAttachmentPath,
  isAllowedAttachmentMimeType,
  MAX_ATTACHMENT_BYTES,
} from "@/lib/contact/attachments";
import { getContactRequestByPublicId } from "@/lib/contact/repository";
import { ticketClaimEmail } from "@/lib/contact/utils";
import { ObjectExistsError, uploadObject } from "@/lib/storage/object-store";
import type { ContactMessageAttachment } from "@/lib/contact/types";
import { rateLimitGuard } from "@/lib/security/rate-limit";
import { getCurrentUser } from "@/lib/admin/require-admin";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const limited = await rateLimitGuard({ route: "public/contact/thread/upload", maxAttempts: 15, windowSeconds: 600, blockDurationSeconds: 1800 });
  if (limited) return limited;

  const sessionUser = await getCurrentUser();
  const userId = sessionUser?.id ?? null;
  // Verified addresses only — see ticketClaimEmail().
  const userEmail = ticketClaimEmail(sessionUser);

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const requestId = id.trim().toLowerCase();

  let body: FormData;
  try {
    body = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const fileValue = body.get("file");
  if (!(fileValue instanceof File)) {
    return NextResponse.json({ error: "Missing file." }, { status: 400 });
  }

  if (!fileValue.type || !isAllowedAttachmentMimeType(fileValue.type)) {
    return NextResponse.json({ error: "File type is not allowed." }, { status: 400 });
  }

  if (fileValue.size <= 0) {
    return NextResponse.json({ error: "File is empty." }, { status: 400 });
  }

  if (fileValue.size > MAX_ATTACHMENT_BYTES) {
    return NextResponse.json(
      { error: "File is too large. Max size is 12 MB." },
      { status: 413 },
    );
  }

  const existingRequest = await getContactRequestByPublicId(requestId);

  if (!existingRequest) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  }

  const existingCustomerEmail =
    typeof existingRequest.customer_email === "string"
      ? existingRequest.customer_email.toLowerCase()
      : null;

  const canAccess =
    existingRequest.user_id === userId ||
    (Boolean(userEmail) &&
      Boolean(existingCustomerEmail) &&
      existingCustomerEmail === userEmail);

  if (!canAccess) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (existingRequest.status === "closed") {
    return NextResponse.json(
      { error: "Ticket is closed and cannot receive attachments." },
      { status: 400 },
    );
  }

  const objectPath = createThreadAttachmentPath(requestId, fileValue.name);
  let publicUrl: string;
  try {
    ({ publicUrl } = await uploadObject(
      CONTACT_ATTACHMENT_BUCKET,
      objectPath,
      fileValue,
      fileValue.type,
    ));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json(
      { error: message },
      { status: err instanceof ObjectExistsError ? 409 : 500 },
    );
  }

  const attachment: ContactMessageAttachment = {
    bucket: CONTACT_ATTACHMENT_BUCKET,
    path: objectPath,
    publicUrl,
    fileName: fileValue.name,
    mimeType: fileValue.type,
    size: fileValue.size,
  };

  return NextResponse.json({ ok: true, attachment });
}
