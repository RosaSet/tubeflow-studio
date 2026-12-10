import crypto from 'node:crypto';
import QRCode from 'qrcode';

export const BAKONG_ACCOUNT_ID = (process.env.BAKONG_ACCOUNT_ID || 'setrosa@bkrt').trim();
export const BAKONG_MERCHANT_NAME = (process.env.BAKONG_MERCHANT_NAME || 'SET ROSA').trim();
export const BAKONG_MERCHANT_CITY = (process.env.BAKONG_MERCHANT_CITY || 'Phnom Penh').trim();

function tlv(tag: string, value: string): string {
  const len = Buffer.byteLength(value, 'utf8');
  return `${tag}${String(len).padStart(2, '0')}${value}`;
}

/**
 * Official EMVCo / NBC KHQR CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF)
 */
function crc16CcittFalse(input: string): string {
  let crc = 0xffff;
  const buf = Buffer.from(input, 'utf8');
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i] << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export interface GeneratedKhqr {
  khqrString: string;
  md5: string;
  qrDataUrl: string;
  accountId: string;
}

/**
 * Generate a 100% NBC-compliant Dynamic Bakong Individual KHQR string + QR Data URL
 * (works completely offline — 0 Bakong API quota used!)
 */
export async function generateDynamicBakongKhqr(params: {
  amountUsd: number;
  billNumber: string;
  accountId?: string;
  merchantName?: string;
  merchantCity?: string;
}): Promise<GeneratedKhqr> {
  const accountId = (params.accountId || BAKONG_ACCOUNT_ID).trim();
  const merchantName = (params.merchantName || BAKONG_MERCHANT_NAME).trim().slice(0, 25);
  const merchantCity = (params.merchantCity || BAKONG_MERCHANT_CITY).trim().slice(0, 15);
  const amountStr = Number(params.amountUsd).toFixed(2);
  const billNo = params.billNumber.trim().slice(0, 25);

  // Tag 29: Individual Bakong Account Information
  const tag29 = tlv('29', tlv('00', accountId));
  // Tag 62: Additional Data Field Template (Bill Number + Store/Terminal Label)
  const tag62 = tlv('62', tlv('01', billNo) + tlv('07', 'TubeFlow'));

  const payloadWithoutCrc =
    tlv('00', '01') + // Payload Format Indicator
    tlv('01', '12') + // Dynamic QR (locked amount)
    tag29 +
    tlv('52', '5999') + // Merchant Category Code
    tlv('53', '840') + // Currency: USD (840)
    tlv('54', amountStr) + // Exact locked amount
    tlv('58', 'KH') + // Country Code
    tlv('59', merchantName) +
    tlv('60', merchantCity) +
    tag62 +
    '6304';

  const crc = crc16CcittFalse(payloadWithoutCrc);
  const khqrString = `${payloadWithoutCrc}${crc}`;
  const md5 = crypto.createHash('md5').update(khqrString, 'utf8').digest('hex');

  const qrDataUrl = await QRCode.toDataURL(khqrString, {
    width: 340,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });

  return { khqrString, md5, qrDataUrl, accountId };
}

/**
 * Optional: Check transaction via NBC Bakong Open API (uses 1 of 100/day quota only when user clicks Verify)
 */
export async function checkBakongTransactionByMd5(md5: string): Promise<{
  ok: boolean;
  paid: boolean;
  amount?: number;
  error?: string;
}> {
  const token = process.env.BAKONG_TOKEN?.trim();
  if (!token) {
    return { ok: false, paid: false, error: 'BAKONG_TOKEN not configured' };
  }
  try {
    const res = await fetch('https://api-bakong.nbc.gov.kh/v1/check_transaction_by_md5', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ md5 }),
    });
    const data = (await res.json()) as {
      responseCode?: number;
      responseMessage?: string;
      data?: { amount?: number; currency?: string; hash?: string };
    };
    if (data.responseCode === 0 && data.data) {
      return { ok: true, paid: true, amount: Number(data.data.amount || 0) };
    }
    return { ok: true, paid: false };
  } catch (err) {
    return { ok: false, paid: false, error: err instanceof Error ? err.message : 'Bakong API error' };
  }
}
