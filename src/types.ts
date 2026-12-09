export type TabId = 'dashboard' | 'scheduler' | 'affiliate' | 'pricing' | 'contact';

export interface AuthUser {
  name: string;
  email: string;
  initials: string;
  plan: string;
}

export type AccentColor =
  | 'blue'
  | 'cyan'
  | 'indigo'
  | 'rose'
  | 'violet'
  | 'sky'
  | 'fuchsia'
  | 'amber'
  | 'emerald';

export interface PageToolItem {
  id: string;
  name: string;
  subtitle: string;
  accent: AccentColor;
  iconKey:
    | 'text'
    | 'photos'
    | 'videos'
    | 'live'
    | 'carousel'
    | 'videoCta'
    | 'photoCta'
    | 'reels'
    | 'instant'
    | 'stories';
}

export interface SocialPlatformItem {
  id: 'youtube' | 'tiktok' | 'instagram' | 'x';
  name: string;
  subtitle: string;
  actions: {
    label: string;
    toolName: string;
    icon: 'video' | 'short' | 'photo' | 'reel' | 'post' | 'thread';
  }[];
}

export interface ScheduledPost {
  id: number;
  title: string;
  platform: string;
  tool: string;
  target: string;
  time: string;
}

export interface FbPage {
  id: string;
  name: string;
  followers: string;
  status: 'Connected' | 'Token Refresh';
  selected?: boolean;
  accessToken?: string;
}

export interface FbAdAccount {
  id: string;
  name: string;
}

export interface FacebookConnection {
  profileName: string;
  profileId: string;
  profilePicture?: string;
  userAccessToken: string;
  mode: 'oauth' | 'graph-api';
  connectedAt: string;
  pages: FbPage[];
  selectedPageIds: string[];
  adAccounts?: FbAdAccount[];
}

export interface AutoReplyRule {
  id: number;
  keyword: string;
  reply: string;
  active: boolean;
}

export interface ChartDataset {
  dates: string[];
  clicks: number[];
  signups: number[];
  subscriptions: number[];
  earned: number[];
}

export type ModalState =
  | { kind: 'none' }
  | { kind: 'composer'; toolName: string; platform: string }
  | { kind: 'delete-posts' }
  | { kind: 'auto-reply' }
  | { kind: 'fb-accounts' }
  | { kind: 'account' }
  | { kind: 'configurations' }
  | { kind: 'legal'; title: string; content: string };
