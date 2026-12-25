import {tr} from '../lib/language';
import { draft, transfer } from '../lib/studio';
import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Facebook,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Upload,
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
  owner: string;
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

function getAuthSessionToken(): string {
  try {
    const raw = localStorage.getItem('pulsepost-session') || localStorage.getItem('pulsepost_session_v1');
    return raw ? (JSON.parse(raw) as { token?: string }).token || '' : '';
  } catch {
    return '';
  }
}

export const VideoCarouselPEStudio: React.FC<VideoCarouselPEStudioProps> = ({
  open,
  onClose,
  owner,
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
  const [publishStepText, setPublishStepText] = useState('');
  const [publishError, setPublishError] = useState('');
  const [publishedLinks, setPublishedLinks] = useState<{ pageName: string; postUrl: string; method: string }[]>([]);
  const [publishMode, setPublishMode] = useState<'now' | 'schedule'>('now');
  const [protectLink, setProtectLink] = useState(true);
  const [savedImages, setSavedImages] = useState<{ id: string; dataUrl: string; label: string }[]>([]);
  const [savedCaptions, setSavedCaptions] = useState<{ id: string; label: string; text: string }[]>(() => {
    const defaults = [
      { id: 'def-1', label: '🔥 Follow Page', text: 'ចុច Follow ផេកដើម្បីទស្សនាវីដេអូថ្មីៗរាល់ថ្ងៃ! ❤️' },
      { id: 'def-2', label: '🎬 ភាគបន្ត', text: 'Share & Follow សម្រាប់ភាគបន្តយប់នេះ! 🔥' },
      { id: 'def-3', label: '#️⃣ Hashtags', text: '#reels #viral #cambodia #fyp #trending' },
    ];
    try {
      const raw = localStorage.getItem('tubeflow-saved-captions');
      if (raw) {
        const parsed = JSON.parse(raw) as { id: string; label: string; text: string }[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return defaults;
  });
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

  const [showAdvancedCard, setShowAdvancedCard] = useState(false);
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
      const tok = getAuthSessionToken();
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

  const [preview, setPreview] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');
  const [ready, setReady] = useState(false);
  const dirty = useRef(false);
  const [upload, setUpload] = useState<number | null>(null);

  useEffect(() => {
    if (!owner || ready || !open) return;
    let alive = true;
    draft<{ cards: CarouselCardItem[]; caption: string; scheduleAt: string; mode: 'now' | 'schedule'; protectLink: boolean; auto: boolean }>(owner)
      .then(saved => {
        if (!alive || !saved) return;
        setCards(saved.cards);
        setCaption(saved.caption);
        setScheduleAt(saved.scheduleAt);
        setPublishMode(saved.mode);
        setProtectLink(saved.protectLink);
        setAutoCaptionEnabled(saved.auto);
        setDraftStatus(tr("ព្រាងបានស្តារឡើងវិញ", "Draft restored"));
      })
      .catch(() => { if (alive) setDraftStatus('Draft storage unavailable'); })
      .finally(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, [owner, open, ready]);

  useEffect(() => {
    if (!owner || !ready || !dirty.current || cards.some(c => c.processing)) return;
    const save = () => {
      if (!dirty.current) return;
      const items = cards.map(c => ({
        ...c, previewSrc: c.previewSrc.startsWith('blob:') ? c.mediaDataUrl || '' : c.previewSrc,
      }));
      draft(owner, {cards: items, caption, scheduleAt, mode: publishMode, protectLink, auto: autoCaptionEnabled})
        .then(() => setDraftStatus(tr("បានរក្សាទុកក្នុងឧបករណ៍នេះ", "Saved on this device")))
        .catch(() => setDraftStatus('Draft not saved · Check browser storage'));
    };
    const timer = window.setTimeout(save, open ? 450 : 0);
    window.addEventListener('pagehide', save);
    return () => { clearTimeout(timer); window.removeEventListener('pagehide', save); };
  }, [owner, ready, cards, caption, scheduleAt, publishMode, protectLink, autoCaptionEnabled, open]);

  if (!open) return null;
  if (owner && !ready) return <div role="status" className="fixed inset-0 z-50 grid place-items-center bg-black/50"><div className="h-48 w-80 animate-pulse rounded-3xl bg-slate-300"/></div>;

  const card1 = cards[0];
  const card2 = cards[1];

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
        headers: { 'Content-Type': 'application/json', Authorization:'Bearer '+getAuthSessionToken() },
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
              posterSrc: resolvedKind === 'image' || !data.streamProxyUrl ? data.thumbProxyUrl || '' : '',
              embedPlatform: data.platform || platform,
            };
          }
          // Auto-fill Card 2 as an IMAGE only when Card 1 is an image or has no direct stream;
          // for real videos, <video onLoadedData> captures an actual video frame (never a profile picture).
          if (
            isCard1 &&
            idx === 1 &&
            c.mediaKind === 'none' &&
            data.thumbProxyUrl &&
            (resolvedKind === 'image' || !data.streamProxyUrl)
          ) {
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
    dirty.current = true;
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      onNotify('Please select a video (MP4/MOV/WebM) or image (JPG/PNG/WebP) file.');
      return;
    }

    updateCard(cardId, {
      videoUrl: file.name,
      processing: true,
      progress: 0,
      statusText: isVideo ? 'Processing uploaded video...' : 'Loading uploaded image...',
    });

    const objectUrl = URL.createObjectURL(file);
    const reader = new FileReader();
    reader.onerror = () => { URL.revokeObjectURL(objectUrl); updateCard(cardId,{processing:false,errorText:'File read failed'}); };
    reader.onprogress = e => { if (e.lengthComputable) updateCard(cardId, {progress: Math.floor(100 * e.loaded / e.total)}); };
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
          const tok = getAuthSessionToken();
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
            const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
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
  };

  const removeCard = (idx: number) => {
    if (cards.length <= 2) {
      onNotify('Video Carousel (Post PE) requires at least 2 cards.');
      return;
    }
    setCards((prev) => prev.filter((_, i) => i !== idx));
  };

  const togglePage = (name: string) => {
    setSelectedPages((prev) =>
      prev.includes(name) ? prev.filter((p) => p !== name) : [...prev, name]
    );
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if(publishing || cards.some(c=>c.processing))return;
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
    setPublishStepText(
      publishMode === 'schedule'
        ? 'Scheduling Post PE cards on Facebook...'
        : 'Preparing Post PE cards & connecting to Facebook...'
    );

    const successes: { pageName: string; postUrl: string; method: string }[] = [];
    const errors: string[] = [];

    for (let i = 0; i < targetPages.length; i++) {
      const page = targetPages[i];
      setPublishStepText(
        `Processing & publishing to ${page.name} (${i + 1}/${targetPages.length})...`
      );

      if (!page.accessToken) {
        errors.push(`${page.name}: Missing Page Access Token (please reconnect Facebook).`);
        continue;
      }
      try {
        setUpload(0);
        const res = await transfer(JSON.stringify({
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
              previewSrc: c.mediaDataUrl && c.previewSrc === c.mediaDataUrl ? '' : c.previewSrc,
              posterSrc: c.posterSrc,
              mediaDataUrl: c.mediaDataUrl,
              mediaKind: c.mediaKind,
            })),
          }), setUpload, '/api/publish-fb-page', getAuthSessionToken());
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
            const tok = getAuthSessionToken();
            if (tok) {
              await fetch('/api/posts/history', {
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

    setUpload(null);
    setPublishing(false);
    if (successes.length && !errors.length) {
      dirty.current = false;
      if (owner) void draft(owner, null).then(() => setDraftStatus('')).catch(() => setDraftStatus('Draft cleanup failed'));
    }

    if (successes.length > 0) {
      setPublishStage('posted');
      setPublishStepText(scheduledUnix ? 'Scheduled · ' + new Date(scheduleAt).toLocaleString() : 'Published to Facebook');
      setPublishedLinks(successes);
      const targetNames = successes.map((s) => s.pageName).join(', ');
      onNotify(`${scheduledUnix ? "Scheduled" : "Published"}: ${targetNames}!`);
    } else {
      setPublishStage('idle');
      setPublishStepText('');
    }

    if (errors.length > 0) {
      setPublishError(errors.join(' | '));
    }
  };

  return (
    <div
      className="tf-overlay fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-slate-950/80 p-0 backdrop-blur-md sm:items-center sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="tf-dialog tf-publish animate-fade-up flex h-[95dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[28px] border border-slate-900/15 bg-white shadow-2xl sm:h-auto sm:max-h-[92vh] sm:rounded-[26px] dark:border-slate-400/20 dark:bg-[#0e1526]">
        {/* Mobile Drag Handle Pill */}
        <div className="flex justify-center pt-2 pb-0.5 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>
        {/* Top Studio Bar */}
        <div className="tf-toolbar flex items-center justify-between gap-3 border-b border-slate-200/80 bg-gradient-to-r from-[#1877F2]/[0.05] via-white to-white px-4 py-3.5 sm:px-6 sm:py-4 dark:border-slate-400/15 dark:from-[#1877F2]/10 dark:via-[#0e1526] dark:to-[#0e1526]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1877F2] to-[#0b5ed7] text-white shadow-md shadow-blue-600/25">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-extrabold tracking-tight text-slate-900 sm:text-lg dark:text-white">
                  {tr("ផុសវីដេអូ Carousel", "Video carousel")}
                </h2>
                <span className="rounded-full bg-[#1877F2]/12 px-2.5 py-0.5 text-[10.5px] font-bold text-[#1877F2] dark:bg-blue-500/20 dark:text-blue-300">
                  Post PE
                </span>
              </div>
              <p className="hidden text-xs text-slate-500 sm:block dark:text-slate-400">
                {tr("Card 1 ជាវីដេអូ និង Card 2 ជារូបភាព — ងាយស្រួល លឿន និងស្អាត", "Video on card 1, image on card 2")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Studio"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-400/20 dark:bg-white/5 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Single-Column Sleek Studio Form */}
        <form
          onChangeCapture={() => { dirty.current = true; }}
          onClickCapture={e => { if ((e.target as HTMLElement).closest('button[type="button"]:not([data-preview])')) dirty.current = true; }}
          onSubmit={handlePublish}
          className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6"
        >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <button data-preview type="button" className="tf-primary rounded-xl px-4 py-2 font-bold text-white" aria-expanded={preview} onClick={() => setPreview(!preview)}>
                  {preview ? tr("លាក់ផ្ទាំងមើលមុន", "Hide preview") : tr("មើលមុន", "Live Preview")}
                </button>
                <span role="status">{draftStatus}</span>
                {draftStatus && <button type="button" className="text-rose-500" onClick={async () => {
                  if (!confirm('Delete the saved draft on this device?')) return;
                  dirty.current = false;
                  try { await draft(owner, null); setDraftStatus(''); } catch { setDraftStatus('Delete failed'); }
                }}>{tr("លុបព្រាង", "Delete draft")}</button>}
              </div>
              {preview && (
                <article className="rounded-2xl border border-slate-300/40 bg-white p-4 text-slate-900 dark:bg-slate-900 dark:text-white">
                  <strong>{selectedPages.join(' · ') || 'Facebook Page'}</strong>
                  <p className="my-3 whitespace-pre-wrap text-sm">{caption}</p>
                  <div className="flex snap-x gap-3 overflow-x-auto">
                    {cards.map(card => <div key={card.id} className="w-4/5 shrink-0 snap-start overflow-hidden rounded-xl border border-slate-400/30 sm:w-[46%]">
                      {card.mediaKind === 'video' && card.previewSrc ? <video className="aspect-video w-full bg-black" controls playsInline preload="metadata" src={card.previewSrc} poster={card.posterSrc} /> :
                        card.previewSrc ? <img className="aspect-video w-full object-cover" src={card.previewSrc} alt="" /> :
                        <div className="grid aspect-video place-items-center bg-blue-500/10">Card {card.id}</div>}
                      <div className="flex items-center justify-between gap-2 p-3 text-xs"><b>{card.headline}</b><span className="shrink-0 rounded-lg bg-blue-500/15 px-2 py-1">{card.ctaType}</span></div>
                    </div>)}
                  </div>
                </article>
              )}
              <label className={'flex cursor-pointer justify-center rounded-xl border-2 border-dashed px-3 py-3 text-center text-xs font-bold ' + (dragging ? 'border-blue-500 bg-blue-500/20' : 'border-blue-400/40 bg-blue-500/5')}
                onDragOver={e => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={e => { e.preventDefault(); setDragging(false); if (!publishing) handleMediaUpload(1, e.dataTransfer.files[0]); }}>
                {tr("ទម្លាក់វីដេអូ ឬរូបភាពនៅទីនេះ · Card 1", "Drop video or photo here · Card 1")}
                <input type="file" className="sr-only" accept="video/*,image/*" disabled={publishing} onChange={e => handleMediaUpload(1,e.target.files?.[0])}/>
              </label>
            </div>
            {/* 1. Unified Card 1 (Video) + Card 2 (Image) Section */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1877F2] text-[11px] font-bold text-white">
                    1
                  </span>
                  <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                    {tr("វីដេអូ & រូបភាព (Card 1 + Card 2)", "Video and photo (cards 1–2)")}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={addCard}
                  className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-semibold text-[#1877F2] transition hover:bg-[#1877F2] hover:text-white dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{tr("បន្ថែមកាត (", "Add card (")}{cards.length}/10)</span>
                </button>
              </div>

              <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 shadow-xs dark:border-slate-400/15 dark:bg-[#0a101f]">
                {/* Video Link Input + Process Button + Upload */}
                {card1 && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_auto]">
                      <div className="relative flex items-center">
                        <input
                          type="text"
                          value={card1.videoUrl}
                          onChange={(e) => updateCard(card1.id, { videoUrl: e.target.value })}
                          onPaste={(e) => {
                            const pasted = e.clipboardData.getData('text');
                            if (/^https?:\/\//i.test(pasted.trim())) {
                              setTimeout(() => processVideoLink(card1.id, pasted.trim()), 50);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              processVideoLink(card1.id, card1.videoUrl);
                            }
                          }}
                          placeholder={tr("បិទភ្ជាប់លីង Facebook / YouTube / TikTok / IG / MP4...", "Paste Facebook, YouTube, TikTok, Instagram or MP4 link")}
                          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-20 pl-3.5 text-xs shadow-2xs outline-none transition focus:border-[#1877F2] focus:ring-2 focus:ring-[#1877F2]/15 dark:border-slate-400/15 dark:bg-[#111829]"
                        />
                        <div className="absolute right-1.5 flex items-center gap-1">
                          {card1.videoUrl && (
                            <button
                              type="button"
                              title={tr("សម្អាតលីង", "Clear link")}
                              onClick={() => updateCard(card1.id, { videoUrl: '' })}
                              className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const text = (await navigator.clipboard.readText()).trim();
                                if (!text) {
                                  onNotify('មិនមានលីងនៅក្នុង Clipboard ទេ សូម Copy លីងជាមុនសិន!');
                                  return;
                                }
                                updateCard(card1.id, { videoUrl: text });
                                if (/^https?:\/\//i.test(text)) {
                                  processVideoLink(card1.id, text);
                                }
                              } catch {
                                onNotify('Browser មិនអនុញ្ញាតឱ្យអាន Clipboard ទេ — សូមចុច Paste ក្នុងប្រអប់លីងផ្ទាល់!');
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10.5px] font-bold text-slate-700 transition hover:bg-[#1877F2] hover:text-white dark:bg-white/10 dark:text-slate-200"
                          >
                            <ClipboardPaste className="h-3 w-3" />
                            <span>Paste</span>
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={card1.processing || !card1.videoUrl.trim()}
                        onClick={() => processVideoLink(card1.id, card1.videoUrl)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1877F2] px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-blue-600/20 transition hover:bg-[#166fe5] disabled:opacity-50"
                      >
                        {card1.processing ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        <span>{tr("ទាញវីដេអូ", "Download")}</span>
                      </button>
                      <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-[#1877F2]/50 hover:text-[#1877F2] dark:border-white/15 dark:bg-white/10 dark:text-slate-200">
                        <Upload className="h-3.5 w-3.5" />
                        <span>Upload MP4</span>
                        <input
                          type="file"
                          accept="video/*,image/*"
                          className="hidden"
                          onChange={(e) => handleMediaUpload(card1.id, e.target.files?.[0])}
                        />
                      </label>
                    </div>

                    {/* Card 1 Processing Bar */}
                    {card1.processing && (
                      <div className="space-y-1.5 rounded-xl border border-blue-500/25 bg-blue-500/10 p-2.5">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-blue-600 dark:text-blue-300">
                          <span className="flex items-center gap-1.5">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            {card1.statusText}
                          </span>
                          <span className="font-mono">{card1.progress}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-blue-500/20">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#1877F2] to-cyan-400 transition-all duration-300"
                            style={{ width: `${card1.progress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Card 1 Error */}
                    {card1.errorText && !card1.processing && (
                      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11.5px] font-medium text-rose-600 dark:text-rose-300">
                        {card1.errorText}
                      </div>
                    )}
                  </div>
                )}

                {/* Side-by-Side Card 1 (Video) + Card 2 (Image) Visual Cards */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* LEFT TILE: CARD 1 VIDEO */}
                  {card1 && (
                    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-white/10 dark:bg-[#111829]">
                      <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2 dark:border-white/10">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#1877F2] dark:text-blue-400">
                          <Film className="h-3.5 w-3.5" />
                          {tr("Card 1 · វីដេអូ", "Card 1 · Video")}
                        </span>
                        {card1.statusText && !card1.processing && (
                          <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                            {tr("រួចរាល់", "Ready")}
                          </span>
                        )}
                      </div>
                      <div className="relative flex h-44 items-center justify-center bg-slate-950/95">
                        {card1.mediaKind === 'video' && card1.previewSrc ? (
                          <video
                            ref={(el) => {
                              videoRefs.current[card1.id] = el;
                            }}
                            src={card1.previewSrc}
                            preload="auto"
                            controls
                            muted
                            playsInline
                            crossOrigin="anonymous"
                            onLoadedData={(e) => {
                              const v = e.currentTarget;
                              if (v.videoWidth <= 0 || v.videoHeight <= 0) return;
                              setCards((prev) => {
                                const c2 = prev[1];
                                if (!c2 || (c2.mediaKind === 'image' && c2.mediaDataUrl)) return prev;
                                if (c2.mediaKind !== 'none' && !c2.statusText.includes('Auto Image')) return prev;
                                try {
                                  const canvas = document.createElement('canvas');
                                  canvas.width = v.videoWidth;
                                  canvas.height = v.videoHeight;
                                  const ctx = canvas.getContext('2d');
                                  if (!ctx) return prev;
                                  ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
                                  const frameDataUrl = canvas.toDataURL('image/jpeg', 0.95);
                                  return prev.map((item, i) =>
                                    i === 1
                                      ? {
                                          ...item,
                                          mediaKind: 'image',
                                          previewSrc: frameDataUrl,
                                          mediaDataUrl: frameDataUrl,
                                          videoUrl: 'Auto Image from Card 1',
                                          statusText: 'រូបភាពពីវីដេអូ Card 1',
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
                            className="h-full w-full object-contain"
                          />
                        ) : card1.mediaKind === 'image' && card1.previewSrc ? (
                          <img src={card1.previewSrc} alt="Card 1" className="h-full w-full object-contain" />
                        ) : card1.mediaKind !== 'none' ? (
                          <div className="px-3 text-center text-xs font-semibold text-white/85">
                            {tr("វីដេអូរួចរាល់ (", "Video ready (")}{card1.embedPlatform || 'Link'})
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-1.5 px-4 text-center text-slate-400">
                            <Film className="h-7 w-7 opacity-45" />
                            <span className="text-[11px] font-medium">
                              {tr("បិទភ្ជាប់លីង ឬ Upload វីដេអូខាងលើ", "Paste a link or upload a video above")}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* RIGHT TILE: CARD 2 IMAGE */}
                  {card2 && (
                    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-white/10 dark:bg-[#111829]">
                      <div className="flex items-center justify-between gap-1 border-b border-slate-100 px-3 py-2 dark:border-white/10">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          <ImageIcon className="h-3.5 w-3.5" />
                          {tr("Card 2 · រូបភាព", "Card 2 · Image")}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => takeFromCard1Video(card2.id, true)}
                            title="ចាប់រូបភាពពី Card 1"
                            className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 text-[10px] font-bold text-[#1877F2] transition hover:bg-[#1877F2] hover:text-white dark:bg-blue-500/15 dark:text-blue-300"
                          >
                            <Camera className="h-3 w-3" />
                            <span>{tr("ពីវីដេអូ", "From video")}</span>
                          </button>
                          <label className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700 transition hover:bg-slate-200 dark:bg-white/10 dark:text-slate-200">
                            <Upload className="h-3 w-3" />
                            <span>Upload</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleMediaUpload(card2.id, e.target.files?.[0])}
                            />
                          </label>
                        </div>
                      </div>
                      <div className="relative flex h-44 items-center justify-center bg-slate-100/80 dark:bg-[#090e1c]">
                        {card2.mediaKind !== 'none' && card2.previewSrc ? (
                          <img
                            src={card2.previewSrc}
                            alt="Card 2"
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-1.5 px-4 text-center text-slate-400">
                            <ImageIcon className="h-7 w-7 opacity-45" />
                            <span className="text-[11px] font-medium">
                              {tr("ទាញពីវីដេអូអូតូ ឬ Upload រូបភាព", "Capture a frame or upload a photo")}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Saved Card 2 Image Library */}
                {card2 && savedImages.length > 0 && (
                  <div className="space-y-1.5 rounded-xl border border-slate-200/80 bg-white p-2.5 dark:border-white/10 dark:bg-[#111829]">
                    <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      🖼️ រូបភាពដែលបានដាក់រួច ({savedImages.length}) — ចុចជ្រើសប្រើ៖
                    </div>
                    <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
                      {savedImages.map((img) => {
                        const isUsed = card2.previewSrc === img.dataUrl || card2.mediaDataUrl === img.dataUrl;
                        return (
                          <div key={img.id} className="relative shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                updateCard(card2.id, {
                                  mediaKind: 'image',
                                  previewSrc: img.dataUrl,
                                  mediaDataUrl: img.dataUrl,
                                  videoUrl: img.label || 'Saved Image',
                                  statusText: 'រូបភាពដែលបានរក្សាទុក',
                                  errorText: '',
                                  processing: false,
                                  progress: 100,
                                });
                                onNotify(`បានជ្រើសរូបភាព "${img.label}" ដាក់លើ Card #2`);
                              }}
                              className={`h-14 w-14 overflow-hidden rounded-lg border-2 transition ${
                                isUsed
                                  ? 'border-[#1877F2] ring-2 ring-[#1877F2]/35'
                                  : 'border-slate-200 hover:border-blue-400 dark:border-white/10'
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
                                  const tok = getAuthSessionToken();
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

                {/* Extra Cards (Card 3+) if user clicked + បន្ថែមកាត */}
                {cards.slice(2).map((extraCard, i) => {
                  const realIdx = i + 2;
                  return (
                    <div
                      key={extraCard.id}
                      className="space-y-2.5 border-t border-slate-900/10 pt-3.5 dark:border-white/10"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                          Card #{realIdx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeCard(realIdx)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{tr("លុបកាត", "Delete card")}</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_auto]">
                        <input
                          type="text"
                          value={extraCard.videoUrl}
                          onChange={(e) => updateCard(extraCard.id, { videoUrl: e.target.value })}
                          placeholder={tr("បិទភ្ជាប់លីងវីដេអូ ឬ Upload...", "Paste video link or upload")}
                          className="rounded-xl border border-slate-900/10 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500 dark:border-slate-400/15 dark:bg-[#111829]"
                        />
                        <button
                          type="button"
                          disabled={extraCard.processing || !extraCard.videoUrl.trim()}
                          onClick={() => processVideoLink(extraCard.id, extraCard.videoUrl)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563eb] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>{tr("ទាញវីដេអូ", "Download")}</span>
                        </button>
                        <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-900/15 bg-white px-3 py-2 text-xs font-semibold text-slate-700 dark:border-white/15 dark:bg-white/10 dark:text-slate-200">
                          <Upload className="h-3.5 w-3.5" />
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="video/*,image/*"
                            className="hidden"
                            onChange={(e) => handleMediaUpload(extraCard.id, e.target.files?.[0])}
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}

                {/* Optional Collapsible Headline & CTA Settings */}
                <div className="border-t border-slate-900/10 pt-2.5 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedCard((v) => !v)}
                    className="text-[11px] font-bold text-slate-500 hover:text-[#1877F2] dark:text-slate-400"
                  >
                    {showAdvancedCard
                      ? tr("▾ លាក់ការកំណត់ Headline & ប៊ូតុង CTA", "▾ Hide headline and CTA")
                      : tr("▸ កែ Headline & ប៊ូតុង Follow (កំណត់អូតូស្រាប់)", "▸ Edit headline and Follow button")}
                  </button>

                  {showAdvancedCard && card1 && (
                    <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-[1.5fr_1fr]">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                          {tr("Headline (ប្រើអូតូសម្រាប់គ្រប់កាត)", "Headline for all cards")}
                        </label>
                        <input
                          type="text"
                          value={card1.headline}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCards((prev) => prev.map((c) => ({ ...c, headline: val })));
                          }}
                          placeholder="Follow our page for more daily stories."
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#1877F2] dark:border-slate-400/15 dark:bg-[#111829]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                          CTA Button
                        </label>
                        <select
                          value={card1.ctaType}
                          onChange={(e) => {
                            const val = e.target.value as CarouselCardItem['ctaType'];
                            setCards((prev) => prev.map((c) => ({ ...c, ctaType: val })));
                          }}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#1877F2] dark:border-slate-400/15 dark:bg-[#111829]"
                        >
                          {CTA_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 2. Main Post Caption */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1877F2] text-[11px] font-bold text-white">
                    2
                  </span>
                  <label
                    htmlFor="pe-caption"
                    className="block text-xs font-extrabold text-slate-800 dark:text-slate-200"
                  >
                    {tr("ខ្លឹមសារផុស (Caption)", "Caption")}
                  </label>
                  {captionAutoFilled && (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                      {tr("បានទាញអូតូពីវីដេអូ", "From video")}
                    </span>
                  )}
                </div>
                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-500 select-none dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={autoCaptionEnabled}
                    onChange={(e) => setAutoCaptionEnabled(e.target.checked)}
                    className="accent-[#1877F2]"
                  />
                  <span>{tr("ទាញ Caption ស្វ័យប្រវត្តិ", "Auto caption")}</span>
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
                placeholder={tr("សរសេរ ឬទាញខ្លឹមសារផុស (Caption) ដោយស្វ័យប្រវត្តិពីលីង...", "Write a caption or import it from a link")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm shadow-2xs outline-none transition focus:border-[#1877F2] focus:bg-white focus:ring-2 focus:ring-[#1877F2]/15 dark:border-slate-400/15 dark:bg-[#090d19]"
              />

              {/* Saved Caption & Hashtag Templates */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {savedCaptions.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="inline-flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white text-[10.5px] font-semibold text-slate-600 shadow-2xs transition hover:border-[#1877F2]/50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setCaption((prev) => (prev.trim() ? `${prev.trim()}\n${tpl.text}` : tpl.text));
                        setCaptionAutoFilled(false);
                      }}
                      title={tpl.text}
                      className="px-2.5 py-1 transition hover:text-[#1877F2]"
                    >
                      {tpl.label}
                    </button>
                    {!tpl.id.startsWith('def-') && (
                      <button
                        type="button"
                        title={tr("លុប Template", "Delete template")}
                        onClick={() => {
                          setSavedCaptions((prev) => {
                            const next = prev.filter((x) => x.id !== tpl.id);
                            try {
                              localStorage.setItem('tubeflow-saved-captions', JSON.stringify(next));
                            } catch {
                              // ignore
                            }
                            return next;
                          });
                        }}
                        className="border-l border-slate-200 px-1.5 py-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500 dark:border-white/10"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
                {caption.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      const clean = caption.trim();
                      const shortLabel = clean.split(/\s+/).slice(0, 3).join(' ').slice(0, 18);
                      const nextItem = {
                        id: `cap-${Date.now()}`,
                        label: `📌 ${shortLabel}${clean.length > 18 ? '…' : ''}`,
                        text: clean,
                      };
                      setSavedCaptions((prev) => {
                        const next = [nextItem, ...prev.filter((x) => x.text !== clean)].slice(0, 10);
                        try {
                          localStorage.setItem('tubeflow-saved-captions', JSON.stringify(next));
                        } catch {
                          // ignore
                        }
                        return next;
                      });
                      onNotify('បានរក្សាទុក Caption Template ទុកប្រើលើកក្រោយ!');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-dashed border-[#1877F2]/40 bg-[#1877F2]/[0.06] px-2.5 py-1 text-[10.5px] font-bold text-[#1877F2] transition hover:bg-[#1877F2] hover:text-white dark:text-blue-300"
                  >
                    <Plus className="h-3 w-3" />
                    <span>{tr("រក្សាទុក Caption នេះ", "Save caption")}</span>
                  </button>
                )}
              </div>
            </div>

            {/* 3. Connected Facebook Pages (Moved to Bottom) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1877F2] text-[11px] font-bold text-white">
                    3
                  </span>
                  <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-200">
                    {tr("ភ្ជាប់ Facebook និងជ្រើសរើសផេក", "Connect Facebook and select Pages")}
                  </label>
                </div>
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
                      {selectedPages.length === fbPages.length ? tr("ដកចេញទាំងអស់", "Deselect all") : tr("ជ្រើសទាំងអស់", "Select all")}
                    </button>
                    <span className="text-slate-400">·</span>
                    <button
                      type="button"
                      onClick={onOpenConnectFb}
                      className="text-[11px] font-semibold text-slate-500 hover:text-indigo-500"
                    >
                      {tr("គ្រប់គ្រងផេក", "Manage Pages")}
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
                        {tr("មិនទាន់បានភ្ជាប់ Facebook ទេ", "Facebook not connected")}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {tr("សូមភ្ជាប់គណនី Facebook ជាមុនសិន ដើម្បីជ្រើសរើសផេកផុស Post PE", "Connect a Facebook account to select Pages")}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenConnectFb}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1877F2] px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-600/30 transition hover:bg-[#166fe5]"
                  >
                    <Facebook className="h-3.5 w-3.5" />
                    <span>{tr("ភ្ជាប់ Facebook", "Connect Facebook")}</span>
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

            {/* Live Processing & Already Posted Status Card */}
            {upload !== null && <div className="text-sm font-bold" role="status">
              {upload < 100 ? 'Upload · ' + upload + '%' : 'Upload 100% · Processing on Facebook'}
              <progress className="w-full" value={upload} max={100} />
            </div>}
            {publishStage === 'processing' && (
              <div className="space-y-2 rounded-2xl border border-indigo-500/35 bg-indigo-500/10 p-4 text-xs">
                <div className="flex items-center justify-between font-bold text-indigo-600 dark:text-indigo-300">
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Processing Post...</span>
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">{publishStepText}</p>
              </div>
            )}

            {publishStage === 'posted' && publishedLinks.length > 0 && (
              <div className="tf-success space-y-2.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/12 p-4 text-xs">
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
                  <span>{tr("៤. ពេលវេលាផុស", "4. Publish time")}</span>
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
                    {tr("ផុសឥឡូវ", "Publish now")}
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
                    {tr("កំណត់ម៉ោងផុស", "Schedule")}
                  </button>
                </div>
              </div>

              {publishMode === "schedule" && <p className="text-xs">{Intl.DateTimeFormat().resolvedOptions().timeZone} · {scheduleAt && new Date(scheduleAt).toLocaleString()}</p>}
              {publishMode === 'schedule' && (
                <div className="space-y-2 pt-1">
                  <input
                    type="datetime-local"
                    max={toLocalDateTimeInput(new Date(Date.now() + 75 * 86400000))}
                    value={scheduleAt}
                    min={toLocalDateTimeInput(new Date(Date.now() + 11 * 60 * 1000))}
                    onChange={(e) => setScheduleAt(e.target.value)}
                    className="w-full rounded-xl border border-slate-900/15 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#111829]"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: tr("+15 នាទី", "+15 minutes"), mins: 15 },
                      { label: tr("+1 ម៉ោង", "+1 hour"), mins: 60 },
                      { label: tr("+3 ម៉ោង", "+3 hours"), mins: 180 },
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
                    {tr("កំណត់ម៉ោងផុសផ្ទាល់លើ Facebook Page (ត្រូវលើសពី ១០ នាទីទៅមុខ)។", "Schedule on Facebook at least 10 minutes ahead.")}
                  </p>
                </div>
              )}

              {/* Protect Link (Private Anti-Repost inside Tool) */}
              <label className="flex cursor-pointer items-center justify-between gap-2 border-t border-slate-900/10 pt-2.5 text-[11px] font-semibold text-slate-600 dark:border-white/10 dark:text-slate-300">
                <span>{tr("🔒 ការពារលីងផុស (Private — អាច Copy លីងបាន តែហាមទាញផុសបន្តក្នុង Tool)", "Protect link from reuse in TubeFlow")}</span>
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
                disabled={publishing || cards.some(c=>c.processing)}
                className={`inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-white transition active:scale-[0.98] disabled:opacity-70 sm:min-h-0 sm:rounded-xl sm:text-xs ${
                  publishStage === 'posted'
                    ? 'bg-emerald-600 shadow-lg shadow-emerald-600/30 hover:bg-emerald-500'
                    : 'btn-3d bg-gradient-to-r from-[#1877F2] to-[#0b5ed7] hover:brightness-110'
                }`}
              >
                {publishing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin sm:h-3.5 sm:w-3.5" />
                    <span>
                      {publishMode === 'schedule' ? tr("កំពុងកំណត់ម៉ោងផុស", "Scheduling") : tr("កំពុងផុស", "Publishing")} {upload!==null && upload<100 ? upload+"%" : ""}...
                    </span>
                  </>
                ) : publishStage === 'posted' ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                    <span>{publishMode === 'schedule' ? tr("បានកំណត់ម៉ោងផុសរួចរាល់ ✓", "Scheduled ✓") : tr("បានផុសជោគជ័យ ✓", "Published ✓")}</span>
                  </>
                ) : publishMode === 'schedule' ? (
                  <>
                    <CalendarClock className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                    <span>{tr("ផុសឥឡូវ (តាមកាលវិភាគ)", "Schedule post")}</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                    <span>{tr("ផុសឥឡូវ", "Publish now")}</span>
                  </>
                )}
              </button>
            </div>
        </form>
      </div>
    </div>
  );
};
