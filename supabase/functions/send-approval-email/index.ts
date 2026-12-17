import { createClient } from 'npm:@supabase/supabase-js@2';

const FROM = 'Društveni krug <noreply@drustvenikrug.hr>';
const ADMIN = 'gordan.belas@gmail.com';
const SITE = 'https://drustvenikrug.hr';
const PLACE = 'Put malog Balana 6, 21000 Trogir';

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

type Msg = { to: string; subject: string; html: string };

async function sendBatch(msgs: Msg[]) {
  let sent = 0;
  for (let i = 0; i < msgs.length; i += 100) {
    const chunk = msgs.slice(i, i + 100);
    const res = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`,
      },
      body: JSON.stringify(
        chunk.map(m => ({ from: FROM, to: [m.to], reply_to: ADMIN, subject: m.subject, html: m.html })),
      ),
    });
    if (res.ok) sent += chunk.length;
    else console.error('Resend', res.status, await res.text());
  }
  return sent;
}

Deno.serve(async (req) => {
  if (req.headers.get('x-webhook-secret') !== Deno.env.get('WEBHOOK_SECRET')) {
    return new Response('forbidden', { status: 403 });
  }
  const body = await req.json();
  const r = body.record;
  const old = body.old_record;
  if (!r || !['approved', 'rejected'].includes(r.status)) return Response.json({ skipped: true });
  if (old && old.status === r.status) return Response.json({ skipped: true });

  const when = new Date(r.requested_date + 'T12:00:00').toLocaleDateString('hr-HR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }) + ' u ' + String(r.requested_time).slice(0, 5);
  const priv = r.visibility === 'private';
  const free = Math.max((r.players ?? 0) - (r.players_have ?? 0), 0);
  const requester = String(r.contact || '').trim().toLowerCase();
  const msgs: Msg[] = [];
  let members = 0;

  if (requester.includes('@')) {
    if (r.status === 'approved') {
      msgs.push({
        to: requester,
        subject: `Termin odobren: ${r.game_name}`,
        html: `
      <p>Bok ${esc(r.name)},</p>
      <p>tvoj prijedlog termina za igru <strong>${esc(r.game_name)}</strong> je odobren.</p>
      <p><strong>Kada:</strong> ${esc(when)}<br>
      <strong>Gdje:</strong> ${PLACE}<br>
      <strong>Vrsta:</strong> ${priv ? 'privatni događaj (društvo je kompletno)' : 'javni događaj, slobodnih mjesta za ostale: ' + free}</p>
      <p>Događaj je objavljen na <a href="${SITE}/dogadaji.html">drustvenikrug.hr/dogadaji.html</a>.</p>
      <p>Društveni krug</p>`,
      });
    } else {
      msgs.push({
        to: requester,
        subject: `Termin nije odobren: ${r.game_name}`,
        html: `
      <p>Bok ${esc(r.name)},</p>
      <p>nažalost, tvoj prijedlog termina za igru <strong>${esc(r.game_name)}</strong>
      (${esc(when)}) ovaj put nismo mogli odobriti.</p>
      <p>Slobodno predloži neki drugi termin na
      <a href="${SITE}/igre.html">drustvenikrug.hr/igre.html</a>
      ili odgovori na ovaj mail ako imaš pitanja.</p>
      <p>Društveni krug</p>`,
      });
    }
  }

  if (r.status === 'approved' && !priv) {
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: accts } = await sb.from('member_accounts').select('user_id,notify_events');
    const want = new Set((accts ?? []).filter(a => a.notify_events !== false).map(a => a.user_id));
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
        subject: `Novi termin: ${r.game_name}`,
        html: `
      <p>Objavljen je novi termin.</p>
      <p><strong>${esc(r.game_name)}</strong><br>
      <strong>Kada:</strong> ${esc(when)}<br>
      <strong>Gdje:</strong> ${PLACE}<br>
      <strong>Slobodnih mjesta:</strong> ${free}</p>
      <p><a href="${SITE}/dogadaji.html">Prijavi se na stranici događaja</a></p>
      <p style="font-size:12px;color:#666">Ne želiš više primati ove obavijesti? Isključi ih na svom <a href="${SITE}/profil.html">profilu</a>.</p>`,
      });
      members++;
    }
  }

  if (!msgs.length) return Response.json({ skipped: true });
  const sent = await sendBatch(msgs);
  return Response.json({ sent, members }, { status: sent ? 200 : 502 });
});
