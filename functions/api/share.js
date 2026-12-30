import { badRequest, notFound } from "./_utils.js";
import { FRIDAY_SELECT } from "./_fridays.js";
import announcement from "../../public/announcement.js";
import shared from "../../public/reminder-message.js";

// /api/share?friday=12 (that Friday's announcement) or ?month=2027-01 (the
// month's schedule) -> opens WhatsApp with the text filled in; the person picks
// the group and presses send. The admin's reminders link here, and the text is
// read when the link is opened, so a later change is included. Public data only.
export async function onRequestGet({ request, env }) {
  const params = new URL(request.url).searchParams;
  const send = (text) => Response.redirect(shared.whatsappShareLink(text), 302);

  const month = params.get("month");
  if (month) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return badRequest("month must look like 2027-01");
    const range = [`${month}-01`, `${month}-31`];
    const { results: fridays } = await env.DB.prepare(`${FRIDAY_SELECT} WHERE f.date >= ? AND f.date <= ? ORDER BY f.date`).bind(...range).all();
    const { results: gatherings } = await env.DB.prepare(
      `SELECT g.date, g.place, g.start_time, g.kultum, COALESCE(p.name, g.speaker_name) AS speaker
       FROM gatherings g LEFT JOIN people p ON p.id = g.speaker_id
       WHERE g.date >= ? AND g.date <= ? ORDER BY g.date, g.start_time`
    ).bind(...range).all();
    const name = announcement.formatDateAnnouncement(range[0]).replace(/^1 /, "");
    return send(announcement.buildMonthText(name, fridays, gatherings));
  }

  const id = Number(params.get("friday"));
  if (!Number.isInteger(id) || id <= 0) return badRequest("friday or month is required");
  const friday = await env.DB.prepare(`${FRIDAY_SELECT} WHERE f.id = ?`).bind(id).first();
  if (!friday) return notFound("friday not found");
  const { results: places } = await env.DB.prepare("SELECT * FROM places").all();
  return send(announcement.buildAnnouncementText(friday, announcement.hadithForDate(friday.date), places));
}
