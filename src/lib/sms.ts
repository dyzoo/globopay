export function normalizeTzPhone(phone: string): string {
  let p = phone.trim().replace(/[\s\-()]/g, "");
  if (p.startsWith("+")) p = p.slice(1);
  if (p.startsWith("0")) p = "255" + p.slice(1);
  if (!p.startsWith("255")) p = "255" + p;
  return p;
}

export async function sendSms(to: string, message: string): Promise<{ ok: boolean; data?: unknown; error?: string }> {
  const phone = normalizeTzPhone(to);
  const key = process.env.NEXT_SMS_API_KEY || process.env.NEXTSMS_TOKEN || "";
  const sender = process.env.NEXT_SMS_SENDER_ID || "GloboPay";
  const base = (process.env.NEXT_SMS_BASE_URL || "https://messaging-service.co.tz").replace(/\/$/, "");

  if (!key) return { ok: false, error: "SMS not configured" };

  // NextSMS single destination endpoint
  const url = `${base}/api/sms/v1/text/single`;
  const body = {
    from: sender,
    to: phone,
    text: message,
  };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Basic ${Buffer.from(key + ":").toString("base64")}`,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    let data: Record<string, unknown>; try { data = JSON.parse(text); } catch { data = { raw: text }; }
    if (!res.ok) return { ok: false, data, error: typeof data.message === "string" ? data.message : `SMS failed (${res.status})` };
    return { ok: true, data };
  } catch (e: unknown) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export function makeOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}
