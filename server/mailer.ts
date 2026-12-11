/**
 * Transactional email over HTTPS APIs (Render Free blocks outbound SMTP ports).
 * Supported providers (first configured wins):
 *   - Resend : RESEND_API_KEY  + EMAIL_FROM  (e.g. "TubeFlow <noreply@tubeflow.space>")
 *   - Brevo  : BREVO_API_KEY   + EMAIL_FROM  (sender must be verified in Brevo)
 */

export function isEmailConfigured(): boolean {
  return Boolean(
    (process.env.RESEND_API_KEY?.trim() || process.env.BREVO_API_KEY?.trim()) && process.env.EMAIL_FROM?.trim()
  );
}

function parseFrom(from: string): { name: string; email: string } {
  const m = from.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (m) return { name: m[1].replace(/^"|"$/g, '') || 'TubeFlow', email: m[2].trim() };
  return { name: 'TubeFlow', email: from.trim() };
}

export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ ok: boolean; error?: string }> {
  const from = process.env.EMAIL_FROM?.trim() || '';
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const brevoKey = process.env.BREVO_API_KEY?.trim();
  if (!from || (!resendKey && !brevoKey)) return { ok: false, error: 'Email provider not configured' };

  try {
    if (resendKey) {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [opts.to], subject: opts.subject, html: opts.html, text: opts.text }),
      });
      if (!r.ok) return { ok: false, error: `Resend ${r.status}: ${(await r.text()).slice(0, 200)}` };
      return { ok: true };
    }
    const sender = parseFrom(from);
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': brevoKey as string, 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender,
        to: [{ email: opts.to }],
        subject: opts.subject,
        htmlContent: opts.html,
        textContent: opts.text,
      }),
    });
    if (!r.ok) return { ok: false, error: `Brevo ${r.status}: ${(await r.text()).slice(0, 200)}` };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Email send failed' };
  }
}

export function buildOtpEmail(name: string, code: string) {
  const subject = `កូដ OTP របស់អ្នក៖ ${code} — TubeFlow Studio`;
  const text = `សួស្តី ${name}\n\nកូដ OTP សម្រាប់កំណត់ពាក្យសម្ងាត់ថ្មី៖ ${code}\nកូដនេះផុតកំណត់ក្នុង ៣០ នាទី។\n\nប្រសិនបើអ្នកមិនបានស្នើសុំទេ សូមមិនអើពើអ៊ីមែលនេះ។`;
  const html = `<!doctype html><html><body style="margin:0;background:#0b1020;padding:24px;font-family:'Kantumruy Pro',Arial,sans-serif">
  <div style="max-width:440px;margin:0 auto;background:#111a33;border:1px solid #26335f;border-radius:20px;padding:28px;color:#e6ebff">
    <div style="font-size:20px;font-weight:800;margin-bottom:4px"><span style="color:#6c8bff">Tube</span><span style="color:#ff4d6d">Flow</span> Studio</div>
    <p style="color:#9fb0e6;font-size:14px;margin:0 0 18px">សួស្តី ${name.replace(/[<>&]/g, '')} 👋</p>
    <p style="font-size:14px;margin:0 0 10px">កូដ OTP សម្រាប់កំណត់ពាក្យសម្ងាត់ថ្មីរបស់អ្នក៖</p>
    <div style="font-size:34px;letter-spacing:10px;font-weight:800;text-align:center;background:#0b1020;border:1px dashed #3a4a85;border-radius:14px;padding:16px 8px;color:#fff">${code}</div>
    <p style="font-size:12px;color:#9fb0e6;margin:16px 0 0">⏳ កូដនេះផុតកំណត់ក្នុង <b>៣០ នាទី</b>។ កុំចែករំលែកកូដនេះជាមួយអ្នកដទៃ។</p>
    <p style="font-size:12px;color:#7183bd;margin:8px 0 0">ប្រសិនបើអ្នកមិនបានស្នើសុំទេ សូមមិនអើពើអ៊ីមែលនេះ។</p>
  </div></body></html>`;
  return { subject, text, html };
}

export function buildReceiptEmail(rc: {
  userName: string;
  planName: string;
  amount: string;
  method: string;
  refCode: string;
  paidUntil: string;
}) {
  const safeName = rc.userName.replace(/[<>&]/g, '');
  const expDate = new Date(rc.paidUntil).toLocaleDateString('en-GB');
  const subject = `វិក្កយបត្រទូទាត់ជោគជ័យ ($${rc.amount}) — TubeFlow Studio`;
  const text = `សួស្តី ${rc.userName}\n\nការទូទាត់របស់អ្នកជោគជ័យហើយ!\n- កញ្ចប់៖ ${rc.planName}\n- ទឹកប្រាក់៖ $${rc.amount} USD (${rc.method})\n- កូដបញ្ជាក់៖ ${rc.refCode}\n- សុពលភាពដល់៖ ${expDate}\n\nសូមអរគុណដែលបានប្រើប្រាស់ TubeFlow Studio!`;
  const html = `<!doctype html><html><body style="margin:0;background:#0b1020;padding:24px;font-family:'Kantumruy Pro',Arial,sans-serif">
  <div style="max-width:460px;margin:0 auto;background:#111a33;border:1px solid #26335f;border-radius:20px;padding:28px;color:#e6ebff">
    <div style="font-size:20px;font-weight:800;margin-bottom:4px"><span style="color:#6c8bff">Tube</span><span style="color:#ff4d6d">Flow</span> Studio</div>
    <div style="display:inline-block;background:rgba(16,185,129,0.16);color:#34d399;border:1px solid rgba(16,185,129,0.35);border-radius:999px;padding:4px 12px;font-size:12px;font-weight:700;margin:8px 0 16px">✅ ទូទាត់ជោគជ័យ</div>
    <p style="color:#9fb0e6;font-size:14px;margin:0 0 14px">សួស្តី ${safeName} 👋 កញ្ចប់សេវាកម្មរបស់អ្នកត្រូវបានដោះសោរួចរាល់!</p>
    <div style="background:#0b1020;border:1px solid #26335f;border-radius:14px;padding:16px;font-size:13px;line-height:1.9">
      <div>📦 កញ្ចប់៖ <b style="color:#fff">${rc.planName}</b></div>
      <div>💵 ទឹកប្រាក់៖ <b style="color:#34d399">$${rc.amount} USD</b> (${rc.method})</div>
      <div>🔑 កូដបញ្ជាក់៖ <code style="color:#93c5fd">${rc.refCode}</code></div>
      <div>⏳ ផុតកំណត់៖ <b style="color:#fff">${expDate}</b></div>
    </div>
    <p style="font-size:12px;color:#7183bd;margin:16px 0 0">ចូលប្រើប្រាស់នៅ <a href="https://tubeflow.space" style="color:#6c8bff">https://tubeflow.space</a></p>
  </div></body></html>`;
  return { subject, text, html };
}
