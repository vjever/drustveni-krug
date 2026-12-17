import { createClient } from "npm:@supabase/supabase-js@2";

const ADMIN = (Deno.env.get("ADMIN_EMAIL") ?? "gordan.belas@gmail.com").toLowerCase();
const SITE = "https://drustvenikrug.hr";
const PLACE = "Put malog Balana 6, 21000 Trogir";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" } as Record<string, string>)[c]
  );
const fmtDate = (d: string) => String(d).split("-").reverse().join(".") + ".";
const page = (h: string, body: string) =>
  `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:20px;color:#222"><h2 style="margin:0 0 12px">${h}</h2>${body}<hr style="border:none;border-top:1px solid #ddd;margin:20px 0"><p style="font-size:12px;color:#666">Društveni krug · ${PLACE}</p></div>`;

type Msg = { to: string; subject: string; html: string };

async function send(msgs: Msg[]) {
  const key = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("RESEND_FROM");
  if (!key || !from) throw new Error("Nedostaju RESEND_API_KEY ili RESEND_FROM.");
  let sent = 0;
  for (let i = 0; i < msgs.length; i += 100) {
    const chunk = msgs.slice(i, i + 100);
    const r = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(
        chunk.map((m) => ({ from, to: [m.to], subject: m.subject, html: m.html, reply_to: ADMIN }))
      ),
    });
    if (r.ok) sent += chunk.length;
    else console.error("Resend", r.status, await r.text());
  }
  return sent;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Metoda nije dopuštena." }, 405);

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  const { data: ud } = await sb.auth.getUser(token);
  if ((ud?.user?.email ?? "").toLowerCase() !== ADMIN) return json({ error: "Samo administrator." }, 403);

  let id: string;
  try {
    id = (await req.json()).request_id;
  } catch {
    return json({ error: "Neispravan zahtjev." }, 400);
  }
  const { data: r } = await sb.from("event_requests").select("*").eq("id", id).maybeSingle();
  if (!r) return json({ error: "Zahtjev nije pronađen." }, 404);
  if (!["approved", "rejected"].includes(r.status)) return json({ error: "Zahtjev još nije odlučen." }, 400);
  if (r.notified_at) return json({ skipped: true, sent: 0 });

  const claim = await sb
    .from("event_requests")
    .update({ notified_at: new Date().toISOString() })
    .eq("id", id)
    .is("notified_at", null)
    .select("id");
  if (!claim.data?.length) return json({ skipped: true, sent: 0 });

  const game = esc(r.game_name);
  const when = `${fmtDate(r.requested_date)} u ${String(r.requested_time).slice(0, 5)}`;
  const details = `<p><strong>${game}</strong><br>${when}<br>${PLACE}</p>`;
  const priv = r.visibility === "private";
  const requester = String(r.contact ?? "").trim().toLowerCase();
  const msgs: Msg[] = [];
  let members = 0;

  if (requester.includes("@")) {
    if (r.status === "approved") {
      msgs.push({
        to: requester,
        subject: `Termin odobren: ${r.game_name}`,
        html: page(
          "Tvoj termin je odobren",
          `<p>Bok ${esc(r.name)},</p><p>tvoj prijedlog termina je odobren.</p>${details}` +
            (priv
              ? `<p>Termin je upisan kao privatni.</p>`
              : `<p>Događaj je objavljen na <a href="${SITE}/dogadaji.html">stranici događaja</a>.</p>`) +
            `<p>Vidimo se za stolom!</p>`
        ),
      });
    } else {
      msgs.push({
        to: requester,
        subject: `Zahtjev za termin: ${r.game_name}`,
        html: page(
          "Zahtjev za termin nije odobren",
          `<p>Bok ${esc(r.name)},</p><p>nažalost ovaj put nismo mogli odobriti tvoj prijedlog termina:</p>${details}` +
            `<p>Slobodno predloži drugi termin na <a href="${SITE}/igre.html">stranici igara</a>. Za pitanja odgovori na ovaj e-mail.</p>`
        ),
      });
    }
  }

  if (r.status === "approved" && !priv) {
    const have = Math.min(r.players_have || 1, r.players);
    const free = r.players - have;
    const { data: accts } = await sb.from("member_accounts").select("user_id,notify_events");
    const want = new Set((accts ?? []).filter((a) => a.notify_events !== false).map((a) => a.user_id));
    const emails = new Set<string>();
    for (let p = 1; ; p++) {
      const { data, error } = await sb.auth.admin.listUsers({ page: p, perPage: 1000 });
      if (error || !data) break;
      for (const u of data.users) {
        if (u.email && u.email_confirmed_at && want.has(u.id)) emails.add(u.email.toLowerCase());
      }
      if (data.users.length < 1000) break;
    }
    emails.delete(ADMIN);
    emails.delete(requester);
    for (const to of emails) {
      msgs.push({
        to,
        subject: `Novi termin: ${r.game_name}, ${fmtDate(r.requested_date)}`,
        html: page(
          "Novi termin je objavljen",
          `${details}<p>Slobodnih mjesta: ${free}</p><p><a href="${SITE}/dogadaji.html">Prijavi se na stranici događaja</a></p>` +
            `<p style="font-size:12px;color:#666">Ne želiš više primati ove obavijesti? Isključi ih na svom <a href="${SITE}/profil.html">profilu</a>.</p>`
        ),
      });
      members++;
    }
  }

  if (!msgs.length) return json({ sent: 0, members: 0 });
  let sent = 0;
  try {
    sent = await send(msgs);
  } catch (e) {
    await sb.from("event_requests").update({ notified_at: null }).eq("id", id);
    return json({ error: String(e) }, 500);
  }
  if (sent === 0) {
    await sb.from("event_requests").update({ notified_at: null }).eq("id", id);
    return json({ error: "Slanje nije uspjelo." }, 502);
  }
  return json({ sent, members });
});
