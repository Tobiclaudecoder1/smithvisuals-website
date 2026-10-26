import { NextRequest, NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import {
  getCampaignById,
  updateCampaign,
  listSubscribers,
} from "@/lib/newsletter/repository";
import { getSmtpConfigFromDb, sendMail } from "@/lib/email/smtp";


const MAX_EMAILS = 500;
const BATCH_SIZE = 50;
const BATCH_DELAY_MS = 1000;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!(await getModuleConfig()).newsletter) {
    return NextResponse.json(
      { error: "Newsletter module disabled" },
      { status: 404 },
    );
  }

  const { id } = await params;
  const campaignId = Number(id);

  try {
    const campaign = await getCampaignById(campaignId);
    if (!campaign) return NextResponse.json({ error: "Kampagne nicht gefunden." }, { status: 404 });

    if (campaign.status !== "draft") {
      return NextResponse.json(
        { error: `Kampagne kann nicht gesendet werden (Status: ${campaign.status}).` },
        { status: 400 },
      );
    }

    // Get SMTP config
    const smtpConfig = await getSmtpConfigFromDb();
    if (!smtpConfig.enabled) {
      return NextResponse.json({ error: "SMTP ist deaktiviert." }, { status: 500 });
    }

    // Get active subscribers matching campaign categories (empty = all)
    let subscribers = await listSubscribers({ status: "active" });

    if (campaign.categories.length > 0) {
      subscribers = subscribers.filter((sub) =>
        sub.categories.length === 0 ||
        campaign.categories.some((cat) => sub.categories.includes(cat)),
      );
    }

    // Cap at MAX_EMAILS
    if (subscribers.length > MAX_EMAILS) {
      subscribers = subscribers.slice(0, MAX_EMAILS);
    }

    if (subscribers.length === 0) {
      return NextResponse.json({ ok: true, sentCount: 0 });
    }

    // Mark campaign as sending
    await updateCampaign(campaignId, { status: "sending" });

    let sentCount = 0;
    const errors: string[] = [];

    // Send in batches
    for (let i = 0; i < subscribers.length; i += BATCH_SIZE) {
      const batch = subscribers.slice(i, i + BATCH_SIZE);

      await Promise.all(
        batch.map(async (sub) => {
          const result = await sendMail({
            to: sub.email,
            subject: campaign.subject,
            html: campaign.body_html,
            text: campaign.body_text ?? undefined,
          });
          if (result.ok) {
            sentCount++;
          } else {
            errors.push(`${sub.email}: ${result.error}`);
          }
        }),
      );

      // Delay between batches (except after last batch)
      if (i + BATCH_SIZE < subscribers.length) {
        await sleep(BATCH_DELAY_MS);
      }
    }

    // Update campaign to sent
    await updateCampaign(campaignId, {
      status: "sent",
      sent_at: new Date().toISOString(),
      sent_count: sentCount,
    });

    return NextResponse.json({ ok: true, sentCount, errors: errors.length > 0 ? errors : undefined });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Fehler beim Senden.";
    // Try to reset campaign status on error
    try {
      await updateCampaign(campaignId, { status: "draft" });
    } catch (resetError) {
      // Campaign stays stuck in "sending" — must be visible.
      console.error(
        `[newsletter] resetting campaign ${campaignId} to draft failed`,
        resetError,
      );
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
