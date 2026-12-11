import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Facebook,
  Film,
  Globe,
  Image as ImageIcon,
  Layers,
  Loader2,
  Play,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { FacebookConnection } from '../types';

export interface CarouselCardItem {
  id: number;
  headline: string;
  ctaType: 'Follow' | 'Learn More' | 'Shop Now' | 'Watch More' | 'Send Message' | 'Sign Up';
  linkUrl: string;
  videoUrl: string;
  mediaKind: 'none' | 'video' | 'image' | 'embed';
  previewSrc: string;
  posterSrc?: string;
  mediaDataUrl?: string;
  embedPlatform?: string;
  processing: boolean;
  progress: number;
  statusText: string;
  errorText?: string;
  muted: boolean;
  gradient: string;
}

interface VideoCarouselPEStudioProps {
  open: boolean;
  onClose: () => void;
  fbConnection: FacebookConnection | null;
  onOpenConnectFb: () => void;
  onNotify: (msg: string) => void;
}

const CARD_GRADIENTS = [
  'from-amber-900/90 via-stone-900 to-emerald-950',
  'from-slate-900 via-amber-950/90 to-zinc-900',
  'from-indigo-950 via-slate-900 to-cyan-950',
  'from-rose-950 via-zinc-900 to-violet-950',
];

const CTA_OPTIONS: CarouselCardItem['ctaType'][] = [
  'Follow',
  'Learn More',
  'Shop Now',
  'Watch More',
  'Send Message',
  'Sign Up',
];

function extractYouTubeId(url: string): string | null {
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  return m ? m[1] : null;
}

function detectPlatform(url: string): CarouselCardItem['embedPlatform'] {
  const lower = url.toLowerCase();
  if (lower.includes('facebook.com') || lower.includes('fb.watch')) return 'Facebook';
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'YouTube';
  if (lower.includes('tiktok.com')) return 'TikTok';
  if (lower.includes('instagram.com')) return 'Instagram';
  return 'Direct';
}

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const VideoCarouselPEStudio: React.FC<VideoCarouselPEStudioProps> = ({
  open,
  onClose,
  fbConnection,
  onOpenConnectFb,
  onNotify,
}) => {
  const fbPages = fbConnection
    ? fbConnection.pages.filter((p) =>
        fbConnection.selectedPageIds?.length ? fbConnection.selectedPageIds.includes(p.id) : true
      )
    : [];

  const [caption, setCaption] = useState(
    'A year full of lessons.\nSome people stayed, some left, and some changed me forever....'
  );
  const [autoCaptionEnabled, setAutoCaptionEnabled] = useState(true);
  const [captionAutoFilled, setCaptionAutoFilled] = useState(false);
  const [selectedPages, setSelectedPages] = useState<string[]>([]);
  const [publishing, setPublishing] = useState(false);
  const [publishStage, setPublishStage] = useState<'idle' | 'processing' | 'posted'>('idle');
  const [publishProgress, setPublishProgress] = useState(0);
  const [publishStepText, setPublishStepText] = useState('');
  const [publishError, setPublishError] = useState('');
  const [publishedLinks, setPublishedLinks] = useState<{ pageName: string; postUrl: string; method: string }[]>([]);
  const [activeCardIdx, setActiveCardIdx] = useState(0);
  const [mobilePane, setMobilePane] = useState<'edit' | 'preview'>('edit');
  const [publishMode, setPublishMode] = useState<'now' | 'schedule'>('now');
  const [protectLink, setProtectLink] = useState(true);
  const [savedImages, setSavedImages] = useState<{ id: string; dataUrl: string; label: string }[]>([]);
  const [scheduleAt, setScheduleAt] = useState(() =>
    toLocalDateTimeInput(new Date(Date.now() + 30 * 60 * 1000))
  );
  const [cards, setCards] = useState<CarouselCardItem[]>([
    {
      id: 1,
      headline: 'Follow our page for more daily stories.',
      ctaType: 'Follow',
      linkUrl: 'https://facebook.com/',
      videoUrl: '',
      mediaKind: 'none',
      previewSrc: '',
      processing: false,
      progress: 0,
      statusText: '',
      muted: true,
      gradient: CARD_GRADIENTS[0],
    },
    {
      id: 2,
      headline: 'Share & follow for part 2 tonight.',
      ctaType: 'Follow',
      linkUrl: 'https://facebook.com/',
      videoUrl: '',
      mediaKind: 'none',
      previewSrc: '',
      processing: false,
      progress: 0,
      statusText: '',
      muted: true,
      gradient: CARD_GRADIENTS[1],
    },
  ]);

  const previewTrackRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<Record<number, HTMLVideoElement | null>>({});

  useEffect(() => {
    if (fbConnection) {
      const enabledPages = fbConnection.pages.filter((p) =>
        fbConnection.selectedPageIds?.length ? fbConnection.selectedPageIds.includes(p.id) : true
      );
      setSelectedPages(enabledPages.map((p) => p.name));
      const firstPage = enabledPages[0];
      if (firstPage) {
        const pageUrl = `https://www.facebook.com/${firstPage.id}`;
        setCards((prev) =>
          prev.map((c) =>
            !c.linkUrl || /^https?:\/\/(www\.)?facebook\.com\/?$/i.test(c.linkUrl)
              ? { ...c, linkUrl: pageUrl }
              : c
          )
        );
      }
    } else {
      setSelectedPages([]);
    }
  }, [fbConnection]);

  useEffect(() => {
    if (!open) return;
    try {
      const raw = localStorage.getItem('pulsepost_session_v1');
      const tok = raw ? (JSON.parse(raw) as { token?: string }).token : '';
      if (!tok) return;
      fetch('/api/user/card-images', {
        headers: { Authorization: `Bearer ${tok}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { ok?: boolean; images?: { id: string; dataUrl: string; label: string }[] } | null) => {
          if (d?.ok && Array.isArray(d.images)) setSavedImages(d.images);
        })
        .catch(() => {});
    } catch {
      // ignore
    }
  }, [open]);

  if (!open) return null;

  const activeCard = cards[activeCardIdx] ?? cards[0];

  const updateCard = (id: number, patch: Partial<CarouselCardItem>) => {
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  // Real video link extraction via local /api/resolve-video (yt-dlp + range proxy)
  const processVideoLink = async (cardId: number, rawUrl: string) => {
    const cleanUrl = rawUrl.trim();
    if (!cleanUrl || !/^https?:\/\//i.test(cleanUrl)) {
      onNotify('Please paste a valid video URL starting with https://');
      return;
    }

    const platform = detectPlatform(cleanUrl);
    updateCard(cardId, {
      videoUrl: cleanUrl,
      processing: true,
      progress: 16,
      errorText: '',
      statusText: `Connecting to ${platform}...`,
      embedPlatform: platform,
    });

    const step1 = setTimeout(() => {
      updateCard(cardId, { progress: 48, statusText: 'Resolving redirect & extracting HD stream...' });
    }, 550);
    const step2 = setTimeout(() => {
      updateCard(cardId, { progress: 78, statusText: 'Preparing playable video preview...' });
    }, 1400);

    try {
      const res = await fetch('/api/resolve-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: cleanUrl,
          fbPages: (fbConnection?.pages || [])
            .filter((p) => Boolean(p.accessToken))
            .map((p) => ({ id: p.id, accessToken: p.accessToken })),
        }),
      });

      const rawText = await res.text();
      let data: {
        ok?: boolean;
        error?: string;
        mediaKind?: 'video' | 'image';
        title?: string;
        description?: string;
        caption?: string;
        platform?: string;
        streamProxyUrl?: string;
        thumbProxyUrl?: string;
      } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error('Server កំពុងមមាញឹក ឬទាញលីងនេះយូរពេក (Timeout) — សូមសាកម្ដងទៀត ឬចុច Upload MP4!');
      }

      clearTimeout(step1);
      clearTimeout(step2);

      if (!res.ok || !data.ok) {
        // Fallback for direct YouTube thumbnail if yt-dlp couldn't fetch stream
        const ytId = extractYouTubeId(cleanUrl);
        if (ytId) {
          updateCard(cardId, {
            processing: false,
            progress: 100,
            errorText: '',
            statusText: 'YouTube preview ready',
            mediaKind: 'image',
            previewSrc: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
            embedPlatform: 'YouTube',
          });
          return;
        }
        throw new Error(data.error || 'Could not extract video from this link.');
      }

      const resolvedKind = data.mediaKind === 'image' ? 'image' : 'video';
      const isCard1 = cards[0]?.id === cardId;
      setCards((prev) =>
        prev.map((c, idx) => {
          if (c.id === cardId) {
            return {
              ...c,
              processing: false,
              progress: 100,
              errorText: '',
              statusText: `${data.platform || platform} ${resolvedKind} ready`,
              mediaKind: resolvedKind,
              previewSrc: data.streamProxyUrl || data.thumbProxyUrl || '',
              posterSrc: data.thumbProxyUrl || '',
              embedPlatform: data.platform || platform,
            };
          }
          // Auto-fill Card 2 as an IMAGE from Card 1's thumbnail if Card 2 is still empty
          if (isCard1 && idx === 1 && c.mediaKind === 'none' && data.thumbProxyUrl) {
            return {
              ...c,
              mediaKind: 'image',
              previewSrc: data.thumbProxyUrl,
              videoUrl: 'Auto Image from Card 1',
              statusText: 'Auto Image from Card 1',
              errorText: '',
              processing: false,
              progress: 100,
            };
          }
          return c;
        })
      );

      const extractedCaption = (data.caption || data.description || data.title || '').trim();
      const isGenericTitle = /^(Resolved Video|Facebook Video|Direct Video|Shared Post)$/i.test(
        extractedCaption
      );

      if (autoCaptionEnabled && extractedCaption && !isGenericTitle) {
        setCaption(extractedCaption);
        setCaptionAutoFilled(true);
      }

      const cardNumber = cards.findIndex((c) => c.id === cardId) + 1;
      onNotify(
        autoCaptionEnabled && extractedCaption && !isGenericTitle
          ? `Video processed on Card #${cardNumber} & auto-filled Caption!`
          : `Video processed & playing on Card #${cardNumber}!`
      );
    } catch (err) {
      clearTimeout(step1);
      clearTimeout(step2);
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not extract video. Make sure the link is a public video/reel or upload MP4.';
      updateCard(cardId, {
        processing: false,
        progress: 0,
        statusText: 'Failed',
        errorText: msg,
        mediaKind: 'none',
        previewSrc: '',
      });
      onNotify(msg);
    }
  };

  // Upload local Video OR Photo file
  const handleMediaUpload = (cardId: number, file?: File) => {
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      onNotify('Please select a video (MP4/MOV/WebM) or image (JPG/PNG/WebP) file.');
      return;
    }

    updateCard(cardId, {
      videoUrl: file.name,
      processing: true,
      progress: 35,
      statusText: isVideo ? 'Processing uploaded video...' : 'Loading uploaded image...',
    });

    const objectUrl = URL.createObjectURL(file);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : undefined;
      updateCard(cardId, {
        processing: false,
        progress: 100,
        errorText: '',
        statusText: isVideo ? 'Uploaded video ready' : 'Uploaded photo ready',
        mediaKind: isVideo ? 'video' : 'image',
        previewSrc: objectUrl,
        mediaDataUrl: dataUrl,
        embedPlatform: 'Direct',
      });
      onNotify(`${isVideo ? 'Video' : 'Photo'} "${file.name}" loaded!`);
      if (!isVideo && dataUrl) {
        try {
          const raw = localStorage.getItem('pulsepost_session_v1');
          const tok = raw ? (JSON.parse(raw) as { token?: string }).token : '';
          if (tok) {
            fetch('/api/user/card-images', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
              body: JSON.stringify({ dataUrl, label: file.name }),
            })
              .then((r) => (r.ok ? r.json() : null))
              .then((d: { ok?: boolean; image?: { id: string; dataUrl: string; label: string } } | null) => {
                if (d?.ok && d.image) {
                  setSavedImages((prev) => [d.image!, ...prev.filter((x) => x.id !== d.image!.id)].slice(0, 12));
                }
              })
              .catch(() => {});
          }
        } catch {
          // ignore
        }
      }
    };
    reader.readAsDataURL(file);
  };

  // Card 2+ action: Capture cover image frame from Card 1 video
  const takeFromCard1Video = (targetCardId: number, asFrameSnapshot: boolean) => {
    const card1 = cards[0];
    if (!card1 || card1.mediaKind === 'none') {
      onNotify('Please add or process a video on Card 1 first!');
      setActiveCardIdx(0);
      return;
    }

    if (asFrameSnapshot && card1.mediaKind === 'video') {
      const videoEl = videoRefs.current[card1.id];
      if (videoEl && videoEl.videoWidth > 0) {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = videoEl.videoWidth;
          canvas.height = videoEl.videoHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
            updateCard(targetCardId, {
              mediaKind: 'image',
              previewSrc: dataUrl,
              mediaDataUrl: dataUrl,
              videoUrl: 'Image captured from Card 1',
              statusText: 'Image from Card 1',
              errorText: '',
              processing: false,
              progress: 100,
            });
            onNotify('Captured cover image from Card 1 video!');
            return;
          }
        } catch {
          // Fallback to poster thumbnail below
        }
      }
      if (card1.posterSrc) {
        updateCard(targetCardId, {
          mediaKind: 'image',
          previewSrc: card1.posterSrc,
          mediaDataUrl: undefined,
          videoUrl: 'Thumbnail from Card 1',
          statusText: 'Image from Card 1',
          errorText: '',
          processing: false,
          progress: 100,
        });
        onNotify('Copied cover image from Card 1 video!');
        return;
      }
      onNotify('Waiting for Card 1 video frame to finish loading — try again in 1 second or Upload an image.');
      return;
    }

    // Clone Card 1 media if explicitly requested
    updateCard(targetCardId, {
      mediaKind: card1.mediaKind,
      previewSrc: card1.previewSrc,
      posterSrc: card1.posterSrc,
      mediaDataUrl: card1.mediaDataUrl,
      videoUrl: card1.videoUrl,
      embedPlatform: card1.embedPlatform,
      statusText: 'Synced from Card 1',
      errorText: '',
      processing: false,
      progress: 100,
    });
    onNotify('Copied media from Card 1 into this card!');
  };

  const addCard = () => {
    if (cards.length >= 10) {
      onNotify('Maximum 10 video cards per Facebook Carousel (Post PE).');
      return;
    }
    const nextCard: CarouselCardItem = {
      id: Date.now(),
      headline: `Follow our page — Card #${cards.length + 1}`,
      ctaType: 'Follow',
      linkUrl: 'https://facebook.com/',
      videoUrl: '',
      mediaKind: 'none',
      previewSrc: '',
      processing: false,
      progress: 0,
      statusText: '',
      muted: true,
      gradient: CARD_GRADIENTS[cards.length % CARD_GRADIENTS.length],
    };
    setCards((prev) => [...prev, nextCard]);
    setActiveCardIdx(cards.length);
  };

  const removeCard = (idx: number) => {
    if (cards.length <= 2) {
      onNotify('Video Carousel (Post PE) requires at least 2 cards.');
      return;
    }
    setCards((prev) => prev.filter((_, i) => i !== idx));
    setActiveCardIdx((prev) => Math.max(0, Math.min(prev, cards.length - 2)));
  };

  const togglePage = (name: string) => {
    setSelectedPages((prev) =>
      prev.includes(name) ? prev.filter((p) => p !== name) : [...prev, name]
    );
  };

  const scrollPreview = (dir: 'left' | 'right') => {
    const el = previewTrackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === 'right' ? 240 : -240, behavior: 'smooth' });
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishError('');
    setPublishedLinks([]);

    if (!fbConnection) {
      onNotify('Please connect your Facebook account first!');
      onOpenConnectFb();
      return;
    }
    const targetPages = fbPages.filter((p) => selectedPages.includes(p.name));
    if (targetPages.length === 0) {
      onNotify('Please select at least 1 Facebook Page to publish.');
      return;
    }

    let scheduledUnix: number | undefined;
    if (publishMode === 'schedule') {
      const ts = new Date(scheduleAt).getTime();
      const minTs = Date.now() + 10 * 60 * 1000;
      const maxTs = Date.now() + 75 * 24 * 60 * 60 * 1000;
      if (!scheduleAt || Number.isNaN(ts) || ts < minTs || ts > maxTs) {
        const errMsg =
          'Facebook requires scheduled time to be at least 10 minutes from now (and within 75 days).';
        setPublishError(errMsg);
        onNotify(errMsg);
        return;
      }
      scheduledUnix = Math.floor(ts / 1000);
    }

    setPublishing(true);
    setPublishStage('processing');
    setPublishProgress(15);
    setPublishStepText(
      publishMode === 'schedule'
        ? 'Scheduling Post PE cards on Facebook...'
        : 'Preparing Post PE cards & connecting to Facebook...'
    );

    const successes: { pageName: string; postUrl: string; method: string }[] = [];
    const errors: string[] = [];

    for (let i = 0; i < targetPages.length; i++) {
      const page = targetPages[i];
      const basePct = Math.round(20 + (i / targetPages.length) * 70);
      setPublishProgress(basePct);
      setPublishStepText(
        `Processing & publishing to ${page.name} (${i + 1}/${targetPages.length})...`
      );

      if (!page.accessToken) {
        errors.push(`${page.name}: Missing Page Access Token (please reconnect Facebook).`);
        continue;
      }
      try {
        const res = await fetch('/api/publish-fb-page', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pageId: page.id,
            pageAccessToken: page.accessToken,
            userAccessToken: page.ownerUserAccessToken || fbConnection.userAccessToken,
            adAccountId: page.ownerAdAccountId || fbConnection.adAccounts?.[0]?.id || '',
            mode: 'pe-carousel',
            caption,
            ...(scheduledUnix ? { scheduledUnix } : {}),
            cards: cards.map((c) => ({
              headline: c.headline,
              ctaType: c.ctaType,
              linkUrl: c.linkUrl,
              previewSrc: c.previewSrc,
              posterSrc: c.posterSrc,
              mediaDataUrl: c.mediaDataUrl,
              mediaKind: c.mediaKind,
            })),
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          postId?: string;
          postUrl?: string;
          method?: string;
          error?: string;
        };
        if (res.ok && data.ok && data.postUrl) {
          successes.push({
            pageName: page.name,
            postUrl: data.postUrl,
            method: data.method || 'feed',
          });
          try {
            const sessRaw = localStorage.getItem('pulsepost_session_v1');
            const tok = sessRaw ? (JSON.parse(sessRaw) as { token?: string }).token : '';
            if (tok) {
              fetch('/api/posts/history', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
                body: JSON.stringify({
                  pageName: page.name,
                  mode: 'Post PE (Video Carousel)',
                  caption,
                  postId: data.postId,
                  postUrl: data.postUrl,
                  scheduledAt: scheduledUnix ? new Date(scheduledUnix * 1000).toISOString() : undefined,
                  status: scheduledUnix ? 'scheduled' : 'published',
                  isProtected: protectLink,
                }),
              }).catch(() => {});
            }
          } catch {
            // ignore history log failure
          }
        } else {
          errors.push(`${page.name}: ${data.error || 'Publish failed'}`);
        }
      } catch (err) {
        errors.push(`${page.name}: ${err instanceof Error ? err.message : 'Network error'}`);
      }
    }

    setPublishing(false);

    if (successes.length > 0) {
      setPublishProgress(100);
      setPublishStage('posted');
      setPublishStepText('Already Posted to Facebook!');
      setPublishedLinks(successes);
      const targetNames = successes.map((s) => s.pageName).join(', ');
      onNotify(`Already Posted LIVE to Facebook: ${targetNames}!`);
    } else {
      setPublishStage('idle');
      setPublishProgress(0);
      setPublishStepText('');
    }

    if (errors.length > 0) {
      setPublishError(errors.join(' | '));
    }
  };

  const displayPageName = selectedPages[0] || fbPages[0]?.name || 'Your Page';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-slate-950/80 p-0 backdrop-blur-md sm:items-center sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-fade-up flex h-[95dvh] w-full max-w-6xl flex-col overflow-hidden rounded-t-[28px] border border-slate-900/15 bg-white shadow-2xl sm:h-auto sm:max-h-[92vh] sm:rounded-[26px] dark:border-slate-400/20 dark:bg-[#0e1526]">
        {/* Mobile Drag Handle Pill */}
        <div className="flex justify-center pt-2 pb-0.5 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>
        {/* Top Studio Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-900/10 px-4 py-3.5 sm:px-6 sm:py-4 dark:border-slate-400/15">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#062592]/30 bg-gradient-to-br from-[#062592]/15 to-[#dc0e28]/15 text-[#062592] sm:h-10 sm:w-10 dark:text-blue-400">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-extrabold tracking-tight text-slate-900 sm:text-lg dark:text-white">
                  ផុសវីដេអូ Carousel
                </h2>
                <span className="rounded-full bg-[#dc0e28]/15 px-2 py-0.5 text-[10.5px] font-bold text-[#dc0e28] dark:text-rose-400">
                  Post PE
                </span>
              </div>
              <p className="hidden text-xs text-slate-500 sm:block dark:text-slate-400">
                បិទភ្ជាប់លីងវីដេអូ ឬ Upload MP4 — Card 1 ជាវីដេអូ និង Card 2 ជារូបភាពដោយស្វ័យប្រវត្តិ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Studio"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-900/10 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-400/20 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mobile-only Edit / Preview Switcher */}
        <div className="grid grid-cols-2 gap-1.5 border-b border-slate-900/10 bg-slate-50 p-2 lg:hidden dark:border-slate-400/15 dark:bg-[#090d18]">
          <button
            type="button"
            onClick={() => setMobilePane('edit')}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              mobilePane === 'edit'
                ? 'bg-gradient-to-r from-[#062592] to-[#dc0e28] text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            កែសម្រួល Post PE
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('preview')}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              mobilePane === 'preview'
                ? 'bg-gradient-to-r from-[#062592] to-[#dc0e28] text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            មើលគំរូផុសជាក់ស្ដែង
          </button>
        </div>

        {/* Body: Split Builder (Left) + Live Facebook Post PE Preview (Right) */}
        <form
          onSubmit={handlePublish}
          className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[1.15fr_1fr]"
        >
          {/* LEFT: Builder Controls */}
          <div
            className={`space-y-5 border-b border-slate-900/10 p-4 sm:p-6 lg:block lg:border-r lg:border-b-0 dark:border-slate-400/15 ${
              mobilePane === 'edit' ? 'block' : 'hidden'
            }`}
          >
            {/* Step 1: Connect Facebook -> Select Target Pages */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-500">
                  ១. ភ្ជាប់ Facebook និងជ្រើសរើសផេក
                </label>
                {fbConnection && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedPages(
                          selectedPages.length === fbPages.length ? [] : fbPages.map((p) => p.name)
                        )
                      }
                      className="text-[11px] font-semibold text-indigo-500 hover:underline"
                    >
                      {selectedPages.length === fbPages.length ? 'ដកចេញទាំងអស់' : 'ជ្រើសទាំងអស់'}
                    </button>
                    <span className="text-slate-400">·</span>
                    <button
                      type="button"
                      onClick={onOpenConnectFb}
                      className="text-[11px] font-semibold text-slate-500 hover:text-indigo-500"
                    >
                      គ្រប់គ្រងផេក
                    </button>
                  </div>
                )}
              </div>

              {!fbConnection ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-blue-500/45 bg-blue-500/[0.07] p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1877F2] text-white shadow-md shadow-blue-500/30">
                      <Facebook className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        មិនទាន់បានភ្ជាប់ Facebook ទេ
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        សូមភ្ជាប់គណនី Facebook ជាមុនសិន ដើម្បីជ្រើសរើសផេកផុស Post PE
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenConnectFb}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1877F2] px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-600/30 transition hover:bg-[#166fe5]"
                  >
                    <Facebook className="h-3.5 w-3.5" />
                    <span>ភ្ជាប់ Facebook</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span className="font-semibold">
                        Connected as {fbConnection.profileName} ({selectedPages.length}/{fbPages.length} Pages)
                      </span>
                    </div>
                    {fbConnection.adAccounts && fbConnection.adAccounts.length > 0 ? (
                      <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-indigo-600 dark:text-indigo-300">
                        Marketing API • {fbConnection.adAccounts[0].name}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenConnectFb}
                        className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-600 hover:bg-amber-500/25 dark:text-amber-300"
                      >
                        Reconnect FB for Video PE (Marketing API)
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {fbPages.map((p) => {
                      const checked = selectedPages.includes(p.name);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => togglePage(p.name)}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                            checked
                              ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                              : 'border-slate-900/10 bg-slate-50 text-slate-600 hover:border-slate-400/40 dark:border-slate-400/15 dark:bg-white/[0.03] dark:text-slate-400'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <img
                              src={
                                p.pictureUrl ||
                                `https://graph.facebook.com/v21.0/${p.id}/picture?type=normal`
                              }
                              alt={p.name}
                              className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-white/15"
                            />
                            <div className="min-w-0">
                              <div className="truncate font-bold">{p.name}</div>
                              <div className="text-[11px] opacity-75">{p.followers} followers</div>
                            </div>
                          </div>
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                              checked
                                ? 'border-indigo-500 bg-indigo-500 text-white'
                                : 'border-slate-400/40'
                            }`}
                          >
                            {checked && <Check className="h-3 w-3 stroke-[3]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Main Post Caption */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="pe-caption"
                    className="block text-xs font-bold text-slate-500"
                  >
                    ២. ខ្លឹមសារផុស (Caption)
                  </label>
                  {captionAutoFilled && (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-500">
                      បានទាញអូតូពីវីដេអូ
                    </span>
                  )}
                </div>
                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-500 select-none dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={autoCaptionEnabled}
                    onChange={(e) => setAutoCaptionEnabled(e.target.checked)}
                    className="accent-indigo-500"
                  />
                  <span>ទាញ Caption ស្វ័យប្រវត្តិ</span>
                </label>
              </div>
              <textarea
                id="pe-caption"
                rows={3}
                value={caption}
                onChange={(e) => {
                  setCaption(e.target.value);
                  setCaptionAutoFilled(false);
                }}
                placeholder="សរសេរ ឬទាញខ្លឹមសារផុស (Caption) ដោយស្វ័យប្រវត្តិពីលីង..."
                className="w-full rounded-xl border border-slate-900/10 bg-slate-100/90 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-400/15 dark:bg-[#090d19]"
              />
              {/* Quick 1-Click Khmer Caption & Hashtag Templates */}
              <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto pb-0.5">
                {[
                  {
                    label: '🛍️ លក់ផលិតផល',
                    text: '🔥 មកដល់ថ្មីហើយបង! គុណភាពល្អ តម្លៃសមរម្យ ដឹកជញ្ជូនរហ័សទូទាំងប្រទេស 🚚\n📩 ចាប់អារម្មណ៍សូម Comment ឬ Inbox មកឥឡូវនេះ!\n#ទំនិញល្អ #លក់អនឡាញ #CambodiaShopping',
                  },
                  {
                    label: '🎬 វីដេអូកម្សាន្ត',
                    text: '✨ មើលដល់ចប់ណា៎! កុំភ្លេចចុច Like & Follow ផេកដើម្បីទទួលបានវីដេអូថ្មីៗរាល់ថ្ងៃ 🎬❤️\n#វីដេអូថ្មី #កម្សាន្ត #ReelsKH',
                  },
                  {
                    label: '⚡ ប្រូម៉ូសិនពិសេស',
                    text: '⚡ ប្រូម៉ូសិនពិសេសមានកំណត់! បញ្ចុះតម្លៃភ្លាមៗសម្រាប់អតិថិជនថ្ងៃនេះ 🎁\n👉 ចុចប៊ូតុងខាងក្រោម ឬ Comment «ចង់បាន» ឥឡូវនេះ!\n#Promotion #SpecialOffer',
                  },
                  {
                    label: '📌 ហៅ Follow ផេក',
                    text: '🙏 សូមជួយចុច Follow ផេកម្នាក់មួយផងបងៗ ដើម្បីកុំឱ្យខកខានមាតិកាល្អៗបន្ទាប់! 💙\n#FollowUs #TubeFlow',
                  },
                ].map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => {
                      setCaption(tpl.text);
                      setCaptionAutoFilled(false);
                      onNotify(`បានដាក់គំរូ "${tpl.label}" រួចរាល់!`);
                    }}
                    className="shrink-0 rounded-lg border border-slate-900/10 bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:border-blue-500/40 hover:text-blue-600 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-200 dark:hover:text-blue-400"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Carousel Cards Tabs + Editor */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500">
                  ៣. កាត Carousel ({cards.length}/10)
                </span>
                <button
                  type="button"
                  onClick={addCard}
                  className="inline-flex items-center gap-1 rounded-full bg-blue-600/12 px-3 py-1 text-xs font-semibold text-blue-600 transition hover:bg-blue-600 hover:text-white dark:text-blue-300"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>បន្ថែមកាត</span>
                </button>
              </div>

              {/* Card Selector Pills */}
              <div className="mb-3 flex flex-wrap gap-1.5">
                {cards.map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveCardIdx(idx)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      activeCardIdx === idx
                        ? 'border-blue-600 bg-[#2563eb] text-white shadow-sm'
                        : 'border-slate-900/10 bg-slate-100 text-slate-600 hover:border-blue-500/40 dark:border-slate-400/15 dark:bg-white/[0.04] dark:text-slate-300'
                    }`}
                  >
                    {c.processing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : c.mediaKind === 'image' ? (
                      <ImageIcon className="h-3.5 w-3.5" />
                    ) : (
                      <Film className="h-3.5 w-3.5" />
                    )}
                    <span>
                      Card {idx + 1} ({idx === 0 ? 'វីដេអូ' : 'រូបភាព'})
                    </span>
                    {c.mediaKind !== 'none' && !c.processing && (
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    )}
                  </button>
                ))}
              </div>

              {/* Active Card Editor Box */}
              {activeCard && (
                <div className="space-y-3 rounded-2xl border border-slate-900/10 bg-slate-50 p-4 dark:border-slate-400/15 dark:bg-[#0a101f]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                        កែសម្រួល Card #{activeCardIdx + 1}
                      </span>
                      {activeCard.statusText && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                            activeCard.processing
                              ? 'bg-amber-500/15 text-amber-500'
                              : 'bg-emerald-500/15 text-emerald-500'
                          }`}
                        >
                          {activeCard.statusText}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCard(activeCardIdx)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>លុបកាត</span>
                    </button>
                  </div>

                  {/* Special Quick Source Bar for Card 2+ (Image Card: Capture from Card 1 Video OR Upload Image) */}
                  {activeCardIdx >= 1 && (
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-blue-500/20 bg-blue-500/[0.06] p-2.5">
                      <span className="text-[11px] font-bold text-blue-600 dark:text-blue-300">
                        រូបភាព Card #{activeCardIdx + 1}:
                      </span>
                      <button
                        type="button"
                        onClick={() => takeFromCard1Video(activeCard.id, true)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#2563eb] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#1d4ed8]"
                      >
                        <Camera className="h-3 w-3" />
                        <span>ចាប់រូបភាពពី Card 1</span>
                      </button>
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-900/15 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:border-blue-500/40 dark:border-white/15 dark:bg-white/10 dark:text-slate-200">
                        <Upload className="h-3 w-3" />
                        <span>Upload រូបភាព</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleMediaUpload(activeCard.id, e.target.files?.[0])}
                        />
                      </label>
                    </div>
                  )}

                  {/* Saved Card 2 Image Library (persists across refresh & devices) */}
                  {activeCardIdx >= 1 && savedImages.length > 0 && (
                    <div className="space-y-1.5 rounded-xl border border-slate-900/10 bg-white/80 p-2.5 dark:border-white/10 dark:bg-[#111829]">
                      <div className="text-[10.5px] font-bold text-slate-500 dark:text-slate-300">
                        🖼️ រូបភាពដែលបាន Upload រក្សាទុក ({savedImages.length}) — ចុចជ្រើសប្រើ៖
                      </div>
                      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
                        {savedImages.map((img) => {
                          const isUsed = activeCard.previewSrc === img.dataUrl || activeCard.mediaDataUrl === img.dataUrl;
                          return (
                            <div key={img.id} className="relative shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  updateCard(activeCard.id, {
                                    mediaKind: 'image',
                                    previewSrc: img.dataUrl,
                                    mediaDataUrl: img.dataUrl,
                                    videoUrl: img.label || 'Saved Image',
                                    statusText: 'រូបភាពដែលបានរក្សាទុក',
                                    errorText: '',
                                    processing: false,
                                    progress: 100,
                                  });
                                  onNotify(`បានជ្រើសរូបភាព "${img.label}" ដាក់លើ Card #${activeCardIdx + 1}`);
                                }}
                                className={`h-14 w-14 overflow-hidden rounded-lg border-2 transition ${
                                  isUsed ? 'border-[#2563eb] ring-2 ring-[#2563eb]/40' : 'border-transparent hover:border-blue-400'
                                }`}
                              >
                                <img src={img.dataUrl} alt={img.label} className="h-full w-full object-cover" />
                              </button>
                              <button
                                type="button"
                                title="លុបរូបភាពនេះ"
                                onClick={() => {
                                  setSavedImages((prev) => prev.filter((x) => x.id !== img.id));
                                  try {
                                    const raw = localStorage.getItem('pulsepost_session_v1');
                                    const tok = raw ? (JSON.parse(raw) as { token?: string }).token : '';
                                    if (tok) {
                                      fetch(`/api/user/card-images?id=${encodeURIComponent(img.id)}`, {
                                        method: 'DELETE',
                                        headers: { Authorization: `Bearer ${tok}` },
                                      }).catch(() => {});
                                    }
                                  } catch {
                                    // ignore
                                  }
                                }}
                                className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white shadow"
                              >
                                ×
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Video Link Input + Process Button + Upload Video/Photo */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_auto]">
                    <input
                      type="text"
                      value={activeCard.videoUrl}
                      onChange={(e) => updateCard(activeCard.id, { videoUrl: e.target.value })}
                      onPaste={(e) => {
                        const pasted = e.clipboardData.getData('text');
                        if (/^https?:\/\//i.test(pasted.trim())) {
                          setTimeout(() => processVideoLink(activeCard.id, pasted.trim()), 50);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          processVideoLink(activeCard.id, activeCard.videoUrl);
                        }
                      }}
                      placeholder="បិទភ្ជាប់លីង Facebook / YouTube / TikTok / MP4..."
                      className="rounded-xl border border-slate-900/10 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-slate-400/15 dark:bg-[#111829]"
                    />
                    <button
                      type="button"
                      disabled={activeCard.processing || !activeCard.videoUrl.trim()}
                      onClick={() => processVideoLink(activeCard.id, activeCard.videoUrl)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563eb] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"
                    >
                      {activeCard.processing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      <span>ទាញវីដេអូ</span>
                    </button>
                    <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-indigo-500/35 bg-indigo-500/10 px-3 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-500/20 dark:text-indigo-300">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="video/*,image/*"
                        className="hidden"
                        onChange={(e) => handleMediaUpload(activeCard.id, e.target.files?.[0])}
                      />
                    </label>
                  </div>

                  {/* Processing Progress Bar */}
                  {activeCard.processing && (
                    <div className="space-y-1.5 rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-3">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                        <span className="flex items-center gap-1.5">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          {activeCard.statusText}
                        </span>
                        <span className="font-mono">{activeCard.progress}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-indigo-500/20">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 transition-all duration-300"
                          style={{ width: `${activeCard.progress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Inline Error Notice if Link Has No Public Video */}
                  {activeCard.errorText && !activeCard.processing && (
                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11.5px] font-medium text-rose-600 dark:text-rose-300">
                      {activeCard.errorText}
                    </div>
                  )}

                  {/* Card Headline */}
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                      Card Headline (Bottom Left)
                    </label>
                    <input
                      type="text"
                      value={activeCard.headline}
                      onChange={(e) => updateCard(activeCard.id, { headline: e.target.value })}
                      placeholder="e.g. Follow our page for more videos"
                      className="w-full rounded-xl border border-slate-900/10 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-slate-400/15 dark:bg-[#111829]"
                    />
                  </div>

                  {/* CTA Button + Link */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                        CTA Button (Bottom Right)
                      </label>
                      <select
                        value={activeCard.ctaType}
                        onChange={(e) =>
                          updateCard(activeCard.id, {
                            ctaType: e.target.value as CarouselCardItem['ctaType'],
                          })
                        }
                        className="w-full rounded-xl border border-slate-900/10 bg-white px-3 py-2 text-xs font-semibold outline-none dark:border-slate-400/15 dark:bg-[#111829]"
                      >
                        {CTA_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                        Page / Destination URL
                      </label>
                      <input
                        type="text"
                        value={activeCard.linkUrl}
                        onChange={(e) => updateCard(activeCard.id, { linkUrl: e.target.value })}
                        placeholder="https://facebook.com/..."
                        className="w-full rounded-xl border border-slate-900/10 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-slate-400/15 dark:bg-[#111829]"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Live Processing & Already Posted Status Card */}
            {publishStage === 'processing' && (
              <div className="space-y-2 rounded-2xl border border-indigo-500/35 bg-indigo-500/10 p-4 text-xs">
                <div className="flex items-center justify-between font-bold text-indigo-600 dark:text-indigo-300">
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Processing Post...</span>
                  </span>
                  <span className="font-mono">{publishProgress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-500/20">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0a2a9c] via-indigo-500 to-[#dc0e28] transition-all duration-300"
                    style={{ width: `${publishProgress}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">{publishStepText}</p>
              </div>
            )}

            {publishStage === 'posted' && publishedLinks.length > 0 && (
              <div className="animate-fade-up space-y-2.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/12 p-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-extrabold text-emerald-600 dark:text-emerald-300">
                    <CheckCircle2 className="h-4.5 w-4.5" />
                    <span>{publishStepText || 'Already Posted!'}</span>
                  </div>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-emerald-600 dark:text-emerald-300">
                    100% Done
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-500/20">
                  <div className="h-full w-full rounded-full bg-emerald-500" />
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {publishedLinks.map((item) => (
                    <a
                      key={item.postUrl}
                      href={item.postUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white transition hover:bg-emerald-500"
                    >
                      <span>View on {item.pageName} →</span>
                    </a>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setPublishStage('idle');
                      setPublishProgress(0);
                      setPublishedLinks([]);
                    }}
                    className="rounded-lg border border-emerald-500/35 px-3 py-1.5 font-semibold text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300"
                  >
                    Post Another
                  </button>
                </div>
              </div>
            )}

            {publishError && (
              <div className="space-y-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
                <div>{publishError}</div>
                {(publishError.includes('expired') || publishError.includes('validating access token')) && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenConnectFb();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1877F2] px-3 py-1.5 text-[11px] font-bold text-white shadow hover:bg-[#166fe5]"
                  >
                    <Facebook className="h-3.5 w-3.5" />
                    <span>សិទ្ធិ Facebook ផុតកំណត់ — ចុចភ្ជាប់ឡើងវិញ</span>
                  </button>
                )}
              </div>
            )}

            {/* 4. Publish Timing: Publish Now vs Schedule Post */}
            <div className="space-y-2.5 rounded-2xl border border-slate-900/10 bg-slate-50/90 p-3.5 dark:border-white/10 dark:bg-[#0a101f]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
                  <CalendarClock className="h-3.5 w-3.5 text-blue-500" />
                  <span>៤. ពេលវេលាផុស</span>
                </label>
                <div className="inline-flex rounded-xl border border-slate-900/10 bg-white p-0.5 text-[11px] font-bold dark:border-white/10 dark:bg-[#111829]">
                  <button
                    type="button"
                    onClick={() => setPublishMode('now')}
                    className={`rounded-lg px-3 py-1 transition ${
                      publishMode === 'now'
                        ? 'bg-[#2563eb] text-white shadow-sm'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                    }`}
                  >
                    ផុសឥឡូវ
                  </button>
                  <button
                    type="button"
                    onClick={() => setPublishMode('schedule')}
                    className={`rounded-lg px-3 py-1 transition ${
                      publishMode === 'schedule'
                        ? 'bg-[#2563eb] text-white shadow-sm'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                    }`}
                  >
                    កំណត់ម៉ោងផុស
                  </button>
                </div>
              </div>

              {publishMode === 'schedule' && (
                <div className="space-y-2 pt-1">
                  <input
                    type="datetime-local"
                    value={scheduleAt}
                    min={toLocalDateTimeInput(new Date(Date.now() + 11 * 60 * 1000))}
                    onChange={(e) => setScheduleAt(e.target.value)}
                    className="w-full rounded-xl border border-slate-900/15 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#111829]"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: '+15 នាទី', mins: 15 },
                      { label: '+1 ម៉ោង', mins: 60 },
                      { label: '+3 ម៉ោង', mins: 180 },
                      { label: 'ស្អែក 9ព្រឹក', mins: -1 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          const d = new Date();
                          if (preset.mins === -1) {
                            d.setDate(d.getDate() + 1);
                            d.setHours(9, 0, 0, 0);
                          } else {
                            d.setMinutes(d.getMinutes() + preset.mins);
                          }
                          setScheduleAt(toLocalDateTimeInput(d));
                        }}
                        className="rounded-lg border border-blue-500/25 bg-blue-500/10 px-2.5 py-1 text-[10.5px] font-bold text-blue-600 transition hover:bg-blue-500/20 dark:text-blue-300"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    កំណត់ម៉ោងផុសផ្ទាល់លើ Facebook Page (ត្រូវលើសពី ១០ នាទីទៅមុខ)។
                  </p>
                </div>
              )}

              {/* Protect Link (Private Anti-Repost inside Tool) */}
              <label className="flex cursor-pointer items-center justify-between gap-2 border-t border-slate-900/10 pt-2.5 text-[11px] font-semibold text-slate-600 dark:border-white/10 dark:text-slate-300">
                <span>🔒 ការពារលីងផុស (Private — អាច Copy លីងបាន តែហាមទាញផុសបន្តក្នុង Tool)</span>
                <input
                  type="checkbox"
                  checked={protectLink}
                  onChange={(e) => setProtectLink(e.target.checked)}
                  className="h-4 w-4 accent-[#2563eb]"
                />
              </label>
            </div>

            {/* Direct Publish Submit Button (Sticky thumb-friendly bar on phone) */}
            <div className="sticky bottom-0 -mx-4 border-t border-slate-900/10 bg-white/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none dark:border-white/10 dark:bg-[#0e1526]/95 sm:dark:bg-transparent">
              <button
                type="submit"
                disabled={publishing}
                className={`inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-white shadow-lg transition active:scale-[0.98] disabled:opacity-70 sm:min-h-0 sm:rounded-xl sm:text-xs ${
                  publishStage === 'posted'
                    ? 'bg-emerald-600 shadow-emerald-600/30 hover:bg-emerald-500'
                    : 'bg-[#2563eb] shadow-blue-600/25 hover:bg-[#1d4ed8]'
                }`}
              >
                {publishing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin sm:h-3.5 sm:w-3.5" />
                    <span>
                      {publishMode === 'schedule' ? 'កំពុងកំណត់ម៉ោងផុស' : 'កំពុងផុស'} ({publishProgress}%)...
                    </span>
                  </>
                ) : publishStage === 'posted' ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                    <span>{publishMode === 'schedule' ? 'បានកំណត់ម៉ោងផុសរួចរាល់ ✓' : 'បានផុសជោគជ័យ ✓'}</span>
                  </>
                ) : publishMode === 'schedule' ? (
                  <>
                    <CalendarClock className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                    <span>ផុសឥឡូវ (តាមកាលវិភាគ)</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                    <span>ផុសឥឡូវ</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* RIGHT: Live Facebook Video Carousel (Post PE) Preview */}
          <div
            className={`flex-col justify-center bg-slate-100/80 p-4 sm:p-6 lg:flex dark:bg-[#090d18] ${
              mobilePane === 'preview' ? 'flex' : 'hidden'
            }`}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                គំរូមើលជាមុន (Live Facebook Post PE)
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => scrollPreview('left')}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-400/25 bg-white text-slate-700 hover:bg-slate-200 dark:bg-[#1c1e21] dark:text-slate-200"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollPreview('right')}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-400/25 bg-white text-slate-700 hover:bg-slate-200 dark:bg-[#1c1e21] dark:text-slate-200"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Authentic Facebook Dark Post Card */}
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#242526] text-[#e4e6eb] shadow-2xl">
              {/* Post Header */}
              <div className="flex items-center gap-2.5 px-4 pt-3.5 pb-2">
                {(() => {
                  const activePg = fbPages.find((p) => p.name === displayPageName) || fbPages[0];
                  const avatarSrc = activePg
                    ? activePg.pictureUrl ||
                      `https://graph.facebook.com/v21.0/${activePg.id}/picture?type=normal`
                    : '';
                  return avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt={displayPageName}
                      className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-blue-500"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-xs font-bold text-white ring-2 ring-blue-500">
                      {displayPageName.slice(0, 2).toUpperCase()}
                    </div>
                  );
                })()}
                <div className="leading-tight">
                  <div className="text-[13.5px]">
                    <strong className="font-semibold text-white">{displayPageName}</strong>{' '}
                    <span className="text-[#b0b3b8]">shared a</span>{' '}
                    <strong className="font-semibold text-white">Page</strong>.
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-[11.5px] text-[#b0b3b8]">
                    <span>Just now</span>
                    <span>·</span>
                    <Globe className="h-3 w-3" />
                  </div>
                </div>
              </div>

              {/* Post Caption */}
              <div className="px-4 pb-3 text-[13.5px] leading-snug whitespace-pre-line text-[#e4e6eb]">
                {caption || 'Your carousel post caption will appear here...'}
              </div>

              {/* Horizontal Swipeable Video Carousel Cards */}
              <div className="relative px-3 pb-4">
                <div
                  ref={previewTrackRef}
                  className="flex gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none]"
                >
                  {cards.map((card, idx) => (
                    <div
                      key={card.id}
                      onClick={() => setActiveCardIdx(idx)}
                      className={`w-[235px] shrink-0 cursor-pointer overflow-hidden rounded-xl border transition ${
                        activeCardIdx === idx
                          ? 'border-blue-500/80 ring-1 ring-blue-500/50'
                          : 'border-white/10'
                      } bg-[#1c1e21]`}
                    >
                      {/* Media Preview Area */}
                      <div
                        className={`relative flex h-[230px] items-center justify-center overflow-hidden bg-gradient-to-br ${card.gradient}`}
                      >
                        {card.processing ? (
                          <div className="flex flex-col items-center gap-2.5 px-4 text-center text-white">
                            <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
                            <div className="text-xs font-bold">Processing Video...</div>
                            <div className="h-1.5 w-32 overflow-hidden rounded-full bg-white/15">
                              <div
                                className="h-full rounded-full bg-cyan-400 transition-all duration-300"
                                style={{ width: `${card.progress}%` }}
                              />
                            </div>
                            <span className="text-[10.5px] text-white/70">{card.statusText}</span>
                          </div>
                        ) : card.mediaKind === 'video' && card.previewSrc ? (
                          <video
                            ref={(el) => {
                              videoRefs.current[card.id] = el;
                            }}
                            src={card.previewSrc}
                            poster={card.posterSrc || undefined}
                            muted={card.muted}
                            loop
                            autoPlay
                            playsInline
                            crossOrigin="anonymous"
                            onLoadedData={(e) => {
                              // Auto-capture a real image frame for Card 2 if Card 2 has no custom image yet
                              if (idx !== 0) return;
                              const v = e.currentTarget;
                              if (v.videoWidth <= 0 || v.videoHeight <= 0) return;
                              setCards((prev) => {
                                const card2 = prev[1];
                                if (!card2 || (card2.mediaKind === 'image' && card2.mediaDataUrl)) return prev;
                                if (card2.mediaKind !== 'none' && !card2.statusText.includes('Auto Image')) return prev;
                                try {
                                  const canvas = document.createElement('canvas');
                                  canvas.width = v.videoWidth;
                                  canvas.height = v.videoHeight;
                                  const ctx = canvas.getContext('2d');
                                  if (!ctx) return prev;
                                  ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
                                  const frameDataUrl = canvas.toDataURL('image/jpeg', 0.9);
                                  return prev.map((item, i) =>
                                    i === 1
                                      ? {
                                          ...item,
                                          mediaKind: 'image',
                                          previewSrc: frameDataUrl,
                                          mediaDataUrl: frameDataUrl,
                                          videoUrl: 'Auto Image from Card 1',
                                          statusText: 'Auto Image from Card 1',
                                          errorText: '',
                                          processing: false,
                                          progress: 100,
                                        }
                                      : item
                                  );
                                } catch {
                                  return prev;
                                }
                              });
                            }}
                            className="h-full w-full object-cover"
                          />
                        ) : card.mediaKind === 'image' && card.previewSrc ? (
                          <>
                            <img
                              src={card.previewSrc}
                              alt={`Card ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                            {card.embedPlatform === 'YouTube' && (
                              <span className="absolute flex h-11 w-11 items-center justify-center rounded-full bg-red-600/90 text-white shadow-lg">
                                <Play className="ml-0.5 h-5 w-5 fill-current" />
                              </span>
                            )}
                          </>
                        ) : card.mediaKind === 'embed' && card.previewSrc ? (
                          card.embedPlatform === 'Facebook' ? (
                            <iframe
                              src={card.previewSrc}
                              title={`FB Video Card ${idx + 1}`}
                              className="h-full w-full border-0 bg-black"
                              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
                              allowFullScreen
                            />
                          ) : (
                            <div className="flex flex-col items-center gap-2 px-4 text-center text-white">
                              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 backdrop-blur-md">
                                <Play className="ml-0.5 h-6 w-6 fill-current" />
                              </span>
                              <span className="rounded-full bg-emerald-500/25 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                                {card.embedPlatform} Video Ready
                              </span>
                              <span className="line-clamp-1 max-w-[190px] font-mono text-[10px] text-white/65">
                                {card.videoUrl}
                              </span>
                            </div>
                          )
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-center text-white/75">
                            <Film className="h-8 w-8 opacity-80" />
                            <span className="rounded-full bg-black/45 px-2.5 py-0.5 text-[11px] font-medium">
                              Video Card #{idx + 1}
                            </span>
                            <span className="text-[10.5px] text-white/55">
                              Paste link or upload media
                            </span>
                          </div>
                        )}

                        {/* Mute/Unmute Toggle Button */}
                        {card.mediaKind === 'video' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateCard(card.id, { muted: !card.muted });
                            }}
                            className="absolute right-2.5 bottom-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/85"
                          >
                            {card.muted ? (
                              <VolumeX className="h-3.5 w-3.5" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        )}
                      </div>

                      {/* Card Footer: Headline + Follow/CTA Button */}
                      <div className="flex items-center justify-between gap-2 bg-[#242526] px-3 py-2.5">
                        <div className="line-clamp-2 text-[12px] leading-tight font-semibold text-[#e4e6eb]">
                          {card.headline || 'Card headline...'}
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#3a3b3c] px-2.5 py-1.5 text-[11.5px] font-semibold text-[#e4e6eb]">
                          {card.ctaType === 'Follow' && <UserPlus className="h-3 w-3" />}
                          <span>{card.ctaType}</span>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Pre-Flight Summary Checklist (fills right pane cleanly like a pro SaaS studio) */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-900/10 bg-white p-3.5 text-xs dark:border-white/10 dark:bg-[#111829]">
              <div className="rounded-xl bg-slate-100/80 px-3 py-2 dark:bg-white/[0.04]">
                <div className="text-[10px] font-bold text-slate-400">ផេកគោលដៅ</div>
                <div className="mt-0.5 truncate font-bold text-slate-800 dark:text-slate-100">
                  {selectedPages.length > 0 ? `${selectedPages.length} ផេក (${selectedPages[0]})` : 'មិនទាន់ជ្រើសផេក'}
                </div>
              </div>
              <div className="rounded-xl bg-slate-100/80 px-3 py-2 dark:bg-white/[0.04]">
                <div className="text-[10px] font-bold text-slate-400">ពេលវេលាផុស</div>
                <div className="mt-0.5 truncate font-bold text-slate-800 dark:text-slate-100">
                  {publishMode === 'schedule' ? `កំណត់ម៉ោង (${scheduleAt.replace('T', ' ')})` : 'ផុសផ្ទាល់ឥឡូវ'}
                </div>
              </div>
              <div className="rounded-xl bg-slate-100/80 px-3 py-2 dark:bg-white/[0.04]">
                <div className="text-[10px] font-bold text-slate-400">Card 1 (វីដេអូ)</div>
                <div className={`mt-0.5 font-bold ${cards[0]?.mediaKind !== 'none' ? 'text-emerald-500' : 'text-amber-500'}`}>
                  {cards[0]?.mediaKind !== 'none' ? 'រួចរាល់ ✓' : 'រង់ចាំវីដេអូ...'}
                </div>
              </div>
              <div className="rounded-xl bg-slate-100/80 px-3 py-2 dark:bg-white/[0.04]">
                <div className="text-[10px] font-bold text-slate-400">Card 2 (រូបភាព)</div>
                <div className={`mt-0.5 font-bold ${cards[1]?.mediaKind !== 'none' ? 'text-emerald-500' : 'text-slate-400'}`}>
                  {cards[1]?.mediaKind !== 'none' ? 'រួចរាល់ ✓' : 'បង្កើតពី Card 1 អូតូ'}
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
