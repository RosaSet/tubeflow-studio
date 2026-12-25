import {tr} from '../lib/language';
import type { AuthUser } from '../types';

export type PlanTierId = 'free' | 'standard' | 'advance' | 'professional' | 'admin';

export const TIER_RANK: Record<PlanTierId, number> = {
  free: 0,
  standard: 1,
  advance: 2,
  professional: 3,
  admin: 99,
};

export interface PlanFeatureRow {
  text: string;
  highlight?: string;
  subItems?: string[];
  icon: 'fb' | 'page' | 'link' | 'text' | 'photo' | 'video' | 'carousel' | 'reply' | 'clone' | 'trash' | 'reels' | 'cta' | 'bolt' | 'stories' | 'live' | 'edit';
}

export interface PlanTierDef {
  id: 'standard' | 'advance' | 'professional';
  name: string;
  priceMonthly: number;
  priceLabel: string;
  abaPayLink: string;
  khqrImage?: string;
  headerBg: string;
  headerText: string;
  includesPrevLabel?: string;
  maxAutoReplyRules: number;
  features: PlanFeatureRow[];
}

export const PLAN_TIERS: PlanTierDef[] = [
  {
    id: 'standard',
    name: 'Standard',
    priceMonthly: 3,
    priceLabel: '$3/ខែ',
    abaPayLink: 'https://pay.ababank.com/oRF8/aa430974',
    khqrImage: '/khqr-3.png',
    headerBg: 'bg-[#c5c9d1]',
    headerText: 'text-white drop-shadow-sm',
    maxAutoReplyRules: 3,
    features: [
      { icon: 'fb', highlight: '20', text: tr("គណនី Facebook (20 Accounts)", "Facebook accounts") },
      { icon: 'page', highlight: tr("គ្មានដែនកំណត់", "Unlimited"), text: tr("ផេក Facebook (Unlimited Pages)", "Facebook Pages") },
      { icon: 'link', text: tr("ចែករំលែក", "Share"), highlight: 'Link' },
      { icon: 'text', text: tr("ផុស", "Post"), highlight: tr("អត្ថបទ (Text)", "Text") },
      { icon: 'photo', text: tr("ផុស", "Post"), highlight: tr("រូបភាព (Photo)", "Photo") },
      { icon: 'video', text: tr("ផុស", "Post"), highlight: tr("វីដេអូ (Video)", "Video") },
      { icon: 'carousel', text: tr("ផុស", "Post"), highlight: 'Video Carousel (Post PE)' },
      { icon: 'carousel', text: tr("ផុស", "Post"), highlight: 'Photo Carousel' },
      { icon: 'reply', text: 'Auto Reply Comments', highlight: tr("(អតិបរមា 3 ច្បាប់)", "(up to 3 rules)") },
    ],
  },
  {
    id: 'advance',
    name: 'Advance',
    priceMonthly: 4,
    priceLabel: '$4/ខែ',
    abaPayLink: 'https://pay.ababank.com/oRF8/hw6upl9e',
    khqrImage: '/khqr-4.png',
    headerBg: 'bg-[#66d11d]',
    headerText: 'text-white',
    includesPrevLabel: tr("រួមបញ្ចូលគ្រប់មុខងារក្នុងកញ្ចប់ Standard", "Everything in Standard"),
    maxAutoReplyRules: 4,
    features: [
      { icon: 'fb', highlight: '40', text: tr("គណនី Facebook (40 Accounts)", "Facebook accounts") },
      { icon: 'clone', text: tr("ទាញវីដេអូពីលីង", "Video downloads"), highlight: '(Clone Videos)' },
      { icon: 'trash', text: tr("លុបផុសចាស់ៗ", "Remove old posts"), highlight: '(Delete Posts)' },
      { icon: 'reels', text: tr("ផុស", "Post"), highlight: 'Reels' },
      { icon: 'cta', text: tr("ផុស", "Post"), highlight: 'Video CTA' },
      { icon: 'cta', text: tr("ផុស", "Post"), highlight: 'Photo CTA' },
      { icon: 'bolt', text: tr("ផុស", "Post"), highlight: 'Instant Experience' },
      { icon: 'photo', text: tr("ផុសរូបភាពច្រើន", "Bulk photos"), highlight: '(Photos in Bulk)' },
      { icon: 'stories', text: tr("ផុស", "Post"), highlight: 'Stories' },
      { icon: 'reply', text: 'Auto Reply Comments', highlight: tr("(អតិបរមា 4 ច្បាប់)", "(up to 4 rules)") },
    ],
  },
  {
    id: 'professional',
    name: 'Professional',
    priceMonthly: 5,
    priceLabel: '$5/ខែ',
    abaPayLink: 'https://pay.ababank.com/oRF8/eyc36b2s',
    khqrImage: '/khqr-5.png',
    headerBg: 'bg-[#00b5e5]',
    headerText: 'text-white',
    includesPrevLabel: tr("រួមបញ្ចូលគ្រប់មុខងារក្នុងកញ្ចប់ Advance", "Everything in Advance"),
    maxAutoReplyRules: 5,
    features: [
      { icon: 'fb', highlight: '60', text: tr("គណនី Facebook (60 Accounts)", "Facebook accounts") },
      {
        icon: 'live',
        text: tr("ផ្សាយផ្ទាល់", "Live streaming"),
        highlight: 'Live Stream',
        subItems: [
          tr("10 Live Streams ក្នុង ១ ថ្ងៃ", "10 streams per day"),
          tr("1 Live Stream ក្នុងពេលតែមួយ", "1 stream at a time"),
          tr("2 ផេក ក្នុង ១ Live Stream", "2 Pages per stream"),
          tr("រយៈពេលអតិបរមា 2 ម៉ោង", "Up to 2 hours"),
          tr("គុណភាពអតិបរមា 480p", "Up to 480p"),
          tr("Custom Watermark (ដាក់ Logo ផ្ទាល់ខ្លួន)", "Custom watermark"),
        ],
      },
      { icon: 'edit', text: 'កែសម្រួលរូបភាព', highlight: '(Edit Photo)' },
      { icon: 'reply', text: 'Auto Reply Comments', highlight: '(អតិបរមា 5 ច្បាប់)' },
    ],
  },
];

export function getUserPlanTier(user: AuthUser | null): PlanTierId {
  if (!user) return 'free';
  if (user.role === 'admin') return 'admin';
  if (!user.paid) return 'free';
  if (user.planTier && user.planTier !== 'free') return user.planTier;
  const p = (user.plan || '').toLowerCase();
  if (p.includes('professional') || p.includes('agency') || p.includes('$5')) return 'professional';
  if (p.includes('advance') || p.includes('pro') || p.includes('$4')) return 'advance';
  return 'standard';
}

export function getRequiredTierForTool(toolIdOrName: string): 'standard' | 'advance' | 'professional' {
  const lower = toolIdOrName.toLowerCase();
  if (lower.includes('live-stream') || lower.includes('live') || lower.includes('ផ្សាយផ្ទាល់')) {
    return 'professional';
  }
  if (
    lower.includes('delete') ||
    lower.includes('លុប') ||
    lower.includes('reel') ||
    lower.includes('video-cta') ||
    lower.includes('video cta') ||
    lower.includes('photo-cta') ||
    lower.includes('photo cta') ||
    lower.includes('ប៊ូតុង cta') ||
    lower.includes('instant') ||
    lower.includes('stories') ||
    lower.includes('youtube') ||
    lower.includes('tiktok') ||
    lower.includes('instagram') ||
    lower.includes('twitter') ||
    lower.startsWith('x ')
  ) {
    return 'advance';
  }
  return 'standard';
}

export function canUserAccessTier(
  user: AuthUser | null,
  requiredTier: 'standard' | 'advance' | 'professional'
): boolean {
  const userTier = getUserPlanTier(user);
  return TIER_RANK[userTier] >= TIER_RANK[requiredTier];
}

export function getTierBadgeLabel(tier: 'standard' | 'advance' | 'professional'): string {
  const plan = PLAN_TIERS.find(p=>p.id===tier)!;
  return plan.name+' $'+plan.priceMonthly;
}
