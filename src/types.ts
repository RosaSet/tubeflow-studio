export type TabId = 'dashboard' | 'pricing' | 'contact' | 'admin';

export type UserRole = 'admin' | 'user';

export interface AuthUser {
  avatar?: string;
  id: string;
  name: string;
  email: string;
  initials: string;
  plan: string;
  planTier?: 'free' | 'standard' | 'advance' | 'professional';
  role: UserRole;
  paid: boolean;
  paidUntil?: string | null;
  paymentStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  referralCode?: string;
  referralCount?: number;
  referralBonusDays?: number;
  token?: string;
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  paid: boolean;
  plan: string;
  planTier?: 'free' | 'standard' | 'advance' | 'professional';
  paidUntil: string | null;
  paymentStatus: 'none' | 'pending' | 'approved' | 'rejected';
  postsCount: number;
  postsToday?: number;
  posts7d?: number;
  postsByDay?: Record<string, number>;
  connectedPagesCount: number;
  createdAt: string;
  lastActiveAt: string;
}

export interface PaymentRequestRecord {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  planName: string;
  amount: string;
  durationDays: number;
  note: string;
  slipDataUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface ActivityLogRecord {
  id: string;
  userEmail: string;
  userName: string;
  action: string;
  detail: string;
  createdAt: string;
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
  pictureUrl?: string;
  ownerProfileId?: string;
  ownerProfileName?: string;
  ownerUserAccessToken?: string;
  ownerAdAccountId?: string;
}

export interface ConnectedFbAccount {
  profileId: string;
  profileName: string;
  profilePicture?: string;
  userAccessToken: string;
  mode: 'oauth' | 'graph-api';
  connectedAt: string;
  pages: FbPage[];
  adAccounts?: FbAdAccount[];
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
  accounts?: ConnectedFbAccount[];
  grantedPermissions?: string[];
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
