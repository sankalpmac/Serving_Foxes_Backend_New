import { Request, Response } from "express";
import { queryAsUser } from "../../../config/database.js";
import { STATUS_CODE } from "../../../common/constants.js";
import { handleError } from "../../../common/error.js";
import { sendResponse } from "../../../common/response.js";

// One line in a lead's timeline.
interface TimelineEntry {
  id: string;
  type: string; // decides the icon and colour on screen
  title: string;
  detail: string | null;
  actor: string | null; // who did it (or who the reply came from)
  at: string;
}

// "not_called" -> "Not Called"
const humanize = (value: string): string =>
  value
    .split(/[\s_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const emailKind = (kind: string): string =>
  kind === "energy" ? "Energy" : "Funding";

// What the old app calls each kind of email reply.
const replyOutcome = (
  classification: string | null,
): { type: string; status: string } => {
  if (classification === "bounce")
    return { type: "email_bounce", status: "Bounced" };
  if (classification === "ignore")
    return { type: "email_screening", status: "Automatic response" };
  if (classification === "negative")
    return { type: "email_reply", status: "Negative reply" };
  return { type: "email_reply", status: "Customer replied" };
};

// GET /api/v1/leads/:id/timeline?timeZone=Asia/Kolkata  (signed in)
// Everything recorded about a lead, newest first: events, calls, emails sent, replies and lemlist messages.
// The database only returns the rows this user is allowed to see.
export const getLeadTimeline = async (req: Request, res: Response) => {
  try {
    const leadId = req.params.id as string;
    const timeZone = (req.query.timeZone as string) || "UTC";

    const formatDate = (iso: string): string =>
      new Date(iso).toLocaleString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone,
      });

    const entries = await queryAsUser(req.user!.id, async (client) => {
      const events = await client.query(
        `select id, type, detail, actor_name, created_at from public.lead_events
         where lead_id = $1 order by created_at desc limit 100`,
        [leadId],
      );
      const calls = await client.query(
        `select c.id, c.outcome, c.notes, c.created_at, coalesce(p.full_name, p.email) as caller_name
         from public.call_logs c left join public.profiles p on p.id = c.caller_id
         where c.lead_id = $1 order by c.created_at desc limit 100`,
        [leadId],
      );
      const emailsSent = await client.query(
        `select id, kind, template_name, subject, body, sent_by_name, sent_at from public.lead_emails
         where lead_id = $1 order by sent_at desc limit 50`,
        [leadId],
      );
      const emailReplies = await client.query(
        `select id, kind, from_email, body, snippet, received_at, classification from public.lead_email_replies
         where lead_id = $1 order by received_at desc limit 50`,
        [leadId],
      );
      const lemlistReplies = await client.query(
        `select id, campaign_name, from_email, to_email, body, snippet, received_at from public.lemlist_replies
         where lead_id = $1 order by received_at desc limit 50`,
        [leadId],
      );
      const lemlistSent = await client.query(
        `select id, from_email, body, sent_by_name, sent_at from public.lemlist_sent
         where lead_id = $1 order by sent_at desc limit 50`,
        [leadId],
      );

      const eventTitle = (type: string, detail: string | null): string => {
        if (type === "follow_up_engine") return detail ?? "Follow-up updated";
        if (type === "created") return "Lead added";
        if (type === "assigned") return `Assigned to ${detail ?? "a caller"}`;
        if (type === "unassigned") return "Unassigned";
        if (type === "call_started") return "Call started";
        if (type === "follow_up_set")
          return `Follow-up set for ${detail ? formatDate(detail) : "later"}`;
        if (type === "follow_up_done") return "Follow-up done";
        return humanize(type);
      };

      // Emails and replies come from their own tables, so their copies in lead_events are skipped.
      const fromOtherTables = [
        "email_sent",
        "email_reply",
        "lemlist_reply",
        "lemlist_reply_sent",
      ];

      const all: TimelineEntry[] = [
        ...events.rows
          .filter((event) => !fromOtherTables.includes(event.type))
          .map((event) => ({
            id: event.id,
            type: event.type,
            title: eventTitle(event.type, event.detail),
            detail: null,
            actor: event.actor_name,
            at: event.created_at,
          })),
        ...calls.rows.map((call) => ({
          id: `call-${call.id}`,
          type: "outcome",
          title: `Outcome logged: ${humanize(call.outcome)}`,
          detail: call.notes,
          actor: call.caller_name,
          at: call.created_at,
        })),
        ...emailsSent.rows.map((email) => ({
          id: `email-${email.id}`,
          type: "email_sent",
          title: `${emailKind(email.kind)} email${email.template_name ? ` "${email.template_name}"` : ""} sent`,
          detail: `${email.subject}\n\n${email.body}`,
          actor: email.sent_by_name,
          at: email.sent_at,
        })),
        ...emailReplies.rows.map((reply) => {
          const outcome = replyOutcome(reply.classification);
          return {
            id: `reply-${reply.id}`,
            type: outcome.type,
            title: `${outcome.status}, ${emailKind(reply.kind)}`,
            detail: reply.body || reply.snippet,
            actor: reply.from_email,
            at: reply.received_at,
          };
        }),
        ...lemlistReplies.rows.map((reply) => ({
          id: `lemlist-${reply.id}`,
          type: "lemlist_reply",
          title: `lemlist reply · ${reply.campaign_name ?? "campaign"}${reply.to_email ? ` (to ${reply.to_email})` : ""}`,
          detail: reply.body || reply.snippet,
          actor: reply.from_email,
          at: reply.received_at,
        })),
        ...lemlistSent.rows.map((message) => ({
          id: `lemlist-sent-${message.id}`,
          type: "lemlist_sent",
          title: `Replied through lemlist from ${message.from_email ?? "the campaign inbox"}`,
          detail: message.body,
          actor: message.sent_by_name,
          at: message.sent_at,
        })),
      ];

      // Newest first
      return all.sort(
        (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
      );
    });

    return sendResponse(res, {
      success: true,
      statusCode: STATUS_CODE.OK,
      message: "Timeline fetched successfully",
      data: entries,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
