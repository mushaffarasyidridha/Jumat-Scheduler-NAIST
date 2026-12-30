import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { buildAdminChatText } from "./reminder-lib.mjs";

const require = createRequire(import.meta.url);
const { whatsappShareLink } = require("../public/reminder-message.js");
const { buildMonthText } = require("../public/announcement.js");

test("the share link has no number and keeps the text", () => {
  const link = new URL(whatsappShareLink("a & b\nc"));
  assert.equal(link.origin + link.pathname, "https://wa.me/");
  assert.equal(link.searchParams.get("text"), "a & b\nc");
});

test("month text lists Fridays and Ramadan evenings", () => {
  const text = buildMonthText(
    "February 2027",
    [{ date: "2027-02-05", venue: "Sentan", primary_name: "Ali", imam_name: null }],
    [{ date: "2027-02-08", start_time: "19:30", place: "", kultum: 1, speaker: null }]
  );
  assert.match(text, /5 February: khatib Ali, imam TBA, Sentan/);
  assert.match(text, /8 February: Isha \+ Tarawih 19:30, place to be announced, kultum TBA/);
});

test("the day-before admin to-do carries the share link", () => {
  const text = buildAdminChatText({
    friday: { id: 12, date: "2027-01-08" }, person: { name: "Cara" }, kind: "admin-1d", days: 1,
    checklist: { byHand: [], open: [] }, siteUrl: "https://s.test",
  });
  assert.match(text, /https:\/\/s\.test\/api\/share\?friday=12/);
});
