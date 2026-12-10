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

  const qrDataUrl = await QRCode.toDataURL(khqrString, {
    width: 340,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#000000',
      light: '#ffffff',
    },
  });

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
