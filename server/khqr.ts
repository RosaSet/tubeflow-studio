import { createRequire } from 'node:module';
import QRCode from 'qrcode';

const require = createRequire(import.meta.url);
const { BakongKHQR, IndividualInfo, khqrData } = require('bakong-khqr') as {
  BakongKHQR: new () => {
    generateIndividual: (info: unknown) => {
      status: { code: number; errorCode: number | null; message: string | null };
      data: { qr: string; md5: string } | null;
    };
  };
  IndividualInfo: new (
    bakongAccountID: string,
    merchantName: string,
    merchantCity: string,
    optional?: {
      currency?: number;
      amount?: number;
      billNumber?: string;
      storeLabel?: string;
      terminalLabel?: string;
      expirationTimestamp?: number;
    },
  ) => unknown;
  khqrData: { currency: { usd: number; khr: number } };
};

export const BAKONG_ACCOUNT_ID = (process.env.BAKONG_ACCOUNT_ID || 'setrosa@bkrt').trim();
export const BAKONG_MERCHANT_NAME = (process.env.BAKONG_MERCHANT_NAME || 'SET ROSA').trim();
export const BAKONG_MERCHANT_CITY = (process.env.BAKONG_MERCHANT_CITY || 'Phnom Penh').trim();

export interface GeneratedKhqr {
  khqrString: string;
  md5: string;
  qrDataUrl: string;
  accountId: string;
  merchantName: string;
}

/**
 * Generate a 100% NBC-official Dynamic Bakong Individual KHQR string + QR Data URL
 * using National Bank of Cambodia's official `bakong-khqr` SDK (includes required Tag 99 timestamp).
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
  const amountNum = Number(Number(params.amountUsd).toFixed(2));
  const billNo = params.billNumber.trim().slice(0, 25);

  const info = new IndividualInfo(accountId, merchantName, merchantCity, {
    currency: khqrData.currency.usd,
    amount: amountNum,
    billNumber: billNo,
    storeLabel: 'TubeFlow',
    expirationTimestamp: Date.now() + 30 * 60 * 1000, // valid 30 minutes
  });

  const generator = new BakongKHQR();
  const generated = generator.generateIndividual(info);
  if (generated.status.code !== 0 || !generated.data?.qr) {
    throw new Error(generated.status.message || 'Failed to generate NBC Bakong KHQR');
  }

  const khqrString = generated.data.qr;
  const md5 = generated.data.md5;

  // Keep a four-module quiet zone and extra redundancy around the center badge.
  const svg = await QRCode.toString(khqrString, {
    type: 'svg',
    margin: 4,
    errorCorrectionLevel: 'H',
    color: { dark: '#ad1530', light: '#ffffff' },
  });
  const badge = `<svg x="43.5%" y="43.5%" width="13%" height="13%" viewBox="0 0 40 40" shape-rendering="geometricPrecision">
    <circle cx="20" cy="20" r="20" fill="white"/>
    <circle cx="20" cy="20" r="17" fill="#ad1530"/>
    <path d="M20 8V32 M26 14C23 10 14 11 14 15.5C14 21.5 26 18 26 24.5C26 29 17 30 13.5 26"
      fill="none" stroke="white" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
  const markedSvg = svg.replace('</svg>', badge + '</svg>');
  const qrDataUrl = 'data:image/svg+xml;base64,' + Buffer.from(markedSvg).toString('base64');

  return { khqrString, md5, qrDataUrl, accountId, merchantName };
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
