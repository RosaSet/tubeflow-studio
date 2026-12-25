import {tr} from '../lib/language';
import type {
  AutoReplyRule,
  ChartDataset,
  FbPage,
  PageToolItem,
  ScheduledPost,
  SocialPlatformItem,
} from '../types';

export const PAGE_TOOLS: PageToolItem[] = [
  { id: 'video-carousel', name: tr("វីដេអូ Carousel (Post PE)", "Video carousel (Post PE)"), subtitle: tr("Card 1 វីដេអូ + Card 2 រូបភាព + ប៊ូតុង Follow", "Video, image and Follow button"), accent: 'violet', iconKey: 'carousel' },
  { id: 'videos', name: tr("ផុសវីដេអូ (Videos)", "Videos"), subtitle: tr("បង្ហោះវីដេអូ HD ចូលផេកផ្ទាល់", "Upload HD videos"), accent: 'indigo', iconKey: 'videos' },
  { id: 'reels', name: tr("ផុស Reels", "Reels"), subtitle: tr("វីដេអូខ្លីបញ្ឈរ 9:16", "9:16 vertical shorts"), accent: 'fuchsia', iconKey: 'reels' },
  { id: 'photos', name: tr("ផុសរូបភាព (Photos)", "Photos"), subtitle: tr("រូបភាពទោល ឬអាល់ប៊ុម", "Single photo or album"), accent: 'cyan', iconKey: 'photos' },
  { id: 'text-link', name: tr("អត្ថបទ & លីង", "Text & links"), subtitle: tr("ផុសសារ និងភ្ជាប់លីងវេបសាយ", "Share a message and link"), accent: 'blue', iconKey: 'text' },
  { id: 'video-cta', name: tr("វីដេអូមានប៊ូតុង CTA", "Video CTA"), subtitle: tr("វីដេអូភ្ជាប់ប៊ូតុងចុចសកម្មភាព", "Video with an action button"), accent: 'blue', iconKey: 'videoCta' },
  { id: 'photo-cta', name: tr("រូបភាពមានប៊ូតុង CTA", "Photo CTA"), subtitle: tr("កាតរូបភាពផ្សព្វផ្សាយចុចបាន", "Clickable image card"), accent: 'sky', iconKey: 'photoCta' },
  { id: 'stories', name: tr("ផុស Stories", "Stories"), subtitle: tr("រូបភាព និងវីដេអូ 24 ម៉ោង", "24-hour photos and videos"), accent: 'emerald', iconKey: 'stories' },
  { id: 'live-stream', name: tr("ផ្សាយផ្ទាល់ (Live)", "Live"), subtitle: tr("ផ្សាយផ្ទាល់វីដេអូតាម RTMP", "Stream via RTMP"), accent: 'rose', iconKey: 'live' },
  { id: 'instant-exp', name: 'Instant Experience', subtitle: tr("ផ្ទាំងបង្ហាញពេញអេក្រង់ទូរស័ព្ទ", "Full-screen mobile experience"), accent: 'amber', iconKey: 'instant' },
];

export const SOCIAL_PLATFORMS: SocialPlatformItem[] = [
  {
    id: 'youtube',
    name: 'YouTube',
    subtitle: 'វីដេអូ និង Shorts',
    actions: [
      { label: 'វីដេអូ', toolName: 'YouTube Videos', icon: 'video' },
      { label: 'Shorts', toolName: 'YouTube Shorts', icon: 'short' },
    ],
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    subtitle: 'វីដេអូ និង រូបភាព',
    actions: [
      { label: 'វីដេអូ', toolName: 'TikTok Videos', icon: 'video' },
      { label: 'រូបភាព Carousel', toolName: 'TikTok Photo Carousel', icon: 'photo' },
    ],
  },
  {
    id: 'instagram',
    name: 'Instagram',
    subtitle: 'Reels និង រូបភាព',
    actions: [
      { label: tr("ផុស Reels", "Reels"), toolName: 'Instagram Reels', icon: 'reel' },
      { label: 'រូបភាព & Carousel', toolName: 'Instagram Photos & Carousel', icon: 'photo' },
    ],
  },
  {
    id: 'x',
    name: 'X (Twitter)',
    subtitle: 'ផុស និង Threads',
    actions: [
      { label: 'ផុស & រូបភាព', toolName: 'X Posts & Media', icon: 'post' },
      { label: 'Threads', toolName: 'X Threads', icon: 'thread' },
    ],
  },
];

export const INITIAL_SCHEDULED_POSTS: ScheduledPost[] = [
  {
    id: 1,
    title: 'Weekend Tech Promo — 9:16 Vertical Reel',
    platform: tr("ផេក Facebook", "Facebook Pages"),
    tool: tr("ផុស Reels", "Reels"),
    target: 'Khmer Tech Daily, Pulse Gadgets',
    time: '2026-12-10 18:30',
  },
  {
    id: 2,
    title: 'Top 5 Editing Shortcuts in 45 Seconds',
    platform: 'YouTube',
    tool: 'YouTube Shorts',
    target: 'Pulse Studio Official',
    time: '2026-12-11 10:00',
  },
  {
    id: 3,
    title: 'New Product Drop Carousel (6 Slides)',
    platform: 'TikTok',
    tool: 'TikTok Photo Carousel',
    target: '@pulsepost.creator',
    time: '2026-12-12 19:00',
  },
];

export const INITIAL_FB_PAGES: FbPage[] = [
  { id: 'pg-1', name: 'Khmer Tech Daily', followers: '124.5K', status: 'Connected' },
  { id: 'pg-2', name: 'Pulse Gadgets Store', followers: '48.2K', status: 'Connected' },
  { id: 'pg-3', name: 'Phnom Penh Foodies', followers: '89.1K', status: 'Connected' },
  { id: 'pg-4', name: 'Creator Tips KH', followers: '31.7K', status: 'Connected' },
];

export const INITIAL_AUTO_REPLY_RULES: AutoReplyRule[] = [
  {
    id: 1,
    keyword: 'price, តម្លៃ, how much',
    reply: 'Thanks for asking! Check full pricing in your inbox 💬',
    active: true,
  },
  {
    id: 2,
    keyword: 'link, លីង, buy',
    reply: 'We just sent you the direct order link via Messenger!',
    active: true,
  },
];

export const AFFILIATE_CHART_DATA: Record<7 | 30 | 90, ChartDataset> = {
  7: {
    dates: ['Dec 03', 'Dec 04', 'Dec 05', 'Dec 06', 'Dec 07', 'Dec 08', 'Dec 09'],
    clicks: [24, 38, 31, 49, 42, 35, 27],
    signups: [4, 7, 5, 9, 6, 4, 3],
    subscriptions: [1, 3, 2, 3, 2, 2, 1],
    earned: [12.4, 28.8, 19.2, 34.0, 21.6, 20.4, 12.0],
  },
  30: {
    dates: ['Nov 14', 'Nov 19', 'Nov 24', 'Nov 29', 'Dec 04', 'Dec 07', 'Dec 09'],
    clicks: [92, 134, 118, 165, 198, 224, 246],
    signups: [14, 21, 18, 27, 32, 35, 38],
    subscriptions: [5, 7, 6, 9, 11, 13, 14],
    earned: [48.0, 72.5, 64.0, 98.2, 118.4, 136.0, 148.4],
  },
  90: {
    dates: ['Sep', 'Oct W2', 'Oct W4', 'Nov W2', 'Nov W4', 'Dec W1', 'Dec W2'],
    clicks: [210, 320, 410, 380, 520, 610, 690],
    signups: [32, 48, 61, 55, 79, 92, 108],
    subscriptions: [11, 18, 22, 20, 29, 34, 41],
    earned: [112.0, 184.5, 236.0, 210.0, 342.4, 498.0, 612.8],
  },
};
