import {draft,transfer} from '../lib/studio';
import {tr} from '../lib/language';
import React, { useEffect, useRef, useState } from 'react';
import { CalendarClock, CheckCircle2, Copy, Facebook, Film, ImagePlus, Loader2, Radio, Search, Trash2, X } from 'lucide-react';
import type { AuthUser, AutoReplyRule, FacebookConnection, ModalState, TabId } from '../types';
import { PAGE_TOOLS, SOCIAL_PLATFORMS } from '../data/studioData';

type ComposerKind =
  | 'videos'
  | 'reels'
  | 'photos'
  | 'text-link'
  | 'video-cta'
  | 'photo-cta'
  | 'stories'
  | 'live-stream'
  | 'instant-exp';

function detectComposerKind(toolName: string): ComposerKind {
  const t = toolName.toLowerCase();
  if (t.includes('live') || toolName.includes('ផ្សាយផ្ទាល់')) return 'live-stream';
  if (t.includes('story') || t.includes('stories')) return 'stories';
  if (t.includes('instant')) return 'instant-exp';
  if ((t.includes('video') || toolName.includes('វីដេអូ')) && t.includes('cta')) return 'video-cta';
  if ((t.includes('photo') || toolName.includes('រូបភាព')) && t.includes('cta')) return 'photo-cta';
  if (t.includes('reel')) return 'reels';
  if (t.includes('video') || toolName.includes('វីដេអូ')) return 'videos';
  if (t.includes('photo') || toolName.includes('រូបភាព')) return 'photos';
  return 'text-link';
}

interface StudioModalsProps {
  user: AuthUser | null;
  modal: ModalState;
  onClose: () => void;
  fbConnection: FacebookConnection | null;
  onOpenConnectFb: () => void;
  autoReplyRules: AutoReplyRule[];
  onAddAutoReply: (rule: Omit<AutoReplyRule, 'id'>) => void;
  onToggleAutoReply: (id: number) => void;
  onNotify: (msg: string) => void;
}

export const StudioModals: React.FC<StudioModalsProps> = ({
  user,
  modal,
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
  const [caption, setCaption] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [ctaType, setCtaType] = useState('LEARN_MORE');
  const [ctaUrl, setCtaUrl] = useState('');
  const [headline, setHeadline] = useState('');
  const [uploadedImage, setUploadedImage] = useState<{ dataUrl: string; name: string } | null>(null);
  const [uploadedVideo, setUploadedVideo] = useState<File | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedPages, setSelectedPages] = useState<string[]>([]);
  const [publishing, setPublishing] = useState(false);
  const [publishDoneLinks, setPublishDoneLinks] = useState<{ pageName: string; postUrl: string; streamUrl?: string }[]>([]);
  const [publishErr, setPublishErr] = useState('');
  const [publishMode, setPublishMode] = useState<'now' | 'schedule'>('now');
  const [scheduleAt, setScheduleAt] = useState(() => {
    const d = new Date(Date.now() + 30 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });

  useEffect(() => {
    if (fbConnection) {
      const enabledPages = fbConnection.pages.filter((p) =>
        fbConnection.selectedPageIds?.length ? fbConnection.selectedPageIds.includes(p.id) : true
      );
      setSelectedPages(enabledPages.map((p) => p.name));
    } else {
      setSelectedPages([]);
    }
  }, [fbConnection]);

  useEffect(() => {
    if (modal.kind === 'composer') {
      setCaption('');
      setMediaUrl('');
      setCtaType('LEARN_MORE');
      setCtaUrl('');
      setHeadline('');
      setUploadedImage(null);
      setUploadedVideo(null);
      setPublishErr('');
      setPublishDoneLinks([]);
      setPublishing(false);
    }
  }, [modal]);

  const [upload,setUpload]=useState<number|null>(null);
  const [preview,showPreview]=useState(false);
  const [videoSrc,setVideoSrc]=useState('');
  const [saved,status]=useState('');
  const [loaded,markLoaded]=useState('');
  const edited=useRef(false);
  const key=modal.kind==='composer' && user ? JSON.stringify([user.id,modal.platform,detectComposerKind(modal.toolName)]) : '';
  useEffect(()=>{
    if(!uploadedVideo){ setVideoSrc(''); return; }
    const src=URL.createObjectURL(uploadedVideo);
    setVideoSrc(src);
    return ()=>URL.revokeObjectURL(src);
  },[uploadedVideo]);

  const details={caption,mediaUrl,ctaType,ctaUrl,headline,uploadedImage,uploadedVideo,publishMode,scheduleAt};
  useEffect(()=>{
    if(!key){markLoaded('');return}
    let active=true;
    edited.current=false;status('');showPreview(false);setPublishMode('now');
    draft<typeof details>(key).then(d=>{
      if(!active||!d)return;
      setCaption(d.caption);setMediaUrl(d.mediaUrl);setCtaType(d.ctaType);setCtaUrl(d.ctaUrl);
      setHeadline(d.headline);setUploadedImage(d.uploadedImage);setUploadedVideo(d.uploadedVideo);
      setPublishMode(d.publishMode);setScheduleAt(d.scheduleAt);status(tr('ព្រាងបានស្តារឡើងវិញ','Draft restored'));
    }).catch(()=>{if(active)status('Draft storage unavailable')}).finally(()=>{if(active)markLoaded(key)});
    return ()=>{active=false};
  },[key]);
  const activeKey=useRef(key);
  activeKey.current=key;
  useEffect(()=>{
    if(!key || loaded!==key || !edited.current)return;
    const save=()=>{
      if(!edited.current)return;
      void draft(key,details).then(()=>status(tr('បានរក្សាទុកក្នុងឧបករណ៍នេះ','Saved on this device'))).catch(()=>status('Draft not saved'));
    };
    const timer=setTimeout(save,450);
    const before=key;
    window.addEventListener('pagehide',save);
    return ()=>{clearTimeout(timer);window.removeEventListener('pagehide',save);if(before!==activeKey.current) save()};
  },[key,loaded,caption,mediaUrl,ctaType,ctaUrl,headline,uploadedImage,uploadedVideo,publishMode,scheduleAt]);

  if(key && loaded!==key)return <div role="status" className="fixed inset-0 z-50 animate-pulse bg-slate-900/40"/>;
  if (modal.kind === 'none' || modal.kind === 'auto-reply') return null;

  const togglePage = (name: string) => {
    setSelectedPages((prev) => (prev.includes(name) ? prev.filter((p) => p !== name) : [...prev, name]));
  };

  let eyebrow = 'STUDIO';
  let title = '';
  let content: React.ReactNode = null;

  if (modal.kind === 'composer') {
    const kind = detectComposerKind(modal.toolName);
    const isVideoKind = kind === 'videos' || kind === 'reels' || kind === 'video-cta';
    const isCtaKind = kind === 'video-cta' || kind === 'photo-cta' || kind === 'instant-exp';
    const isLiveKind = kind === 'live-stream';
    const isStoryKind = kind === 'stories';

    eyebrow = `${modal.platform} • ផ្ទាំងផុស`;
    title = `ផុស៖ ${modal.toolName}`;
    content = (
      <form
        onChangeCapture={()=>{edited.current=true}}
        onClickCapture={e=>{if((e.target as HTMLElement).closest('button[type="button"]:not([data-preview])'))edited.current=true}}
        onSubmit={async (e) => {
          e.preventDefault();
          setPublishErr('');
          if (modal.platform === 'Facebook Pages' && !fbConnection) {
            onNotify('សូមភ្ជាប់គណនី Facebook ជាមុនសិន!');
            onOpenConnectFb();
            return;
          }
          const targetPages = fbPages.filter((p) => selectedPages.includes(p.name));
          if (modal.platform === 'Facebook Pages' && targetPages.length === 0) {
            onNotify('សូមជ្រើសរើសយ៉ាងហោចណាស់ ១ ផេកដើម្បីផុស។');
            return;
          }

          if (modal.platform === 'Facebook Pages') {
            let scheduledUnix: number | undefined;
            if (!isLiveKind && !isStoryKind && publishMode === 'schedule') {
              const ts = new Date(scheduleAt).getTime();
              const minTs = Date.now() + 10 * 60 * 1000;
              const maxTs = Date.now() + 75 * 24 * 60 * 60 * 1000;
              if (!scheduleAt || Number.isNaN(ts) || ts < minTs || ts > maxTs) {
                const msg = 'ម៉ោងកំណត់ផុសត្រូវតែចាប់ពី ១០ នាទីឡើងទៅ (ក្នុងរយៈពេល ៧៥ ថ្ងៃ)។';
                setPublishErr(msg);
                onNotify(msg);
                return;
              }
              scheduledUnix = Math.floor(ts / 1000);
            }

            if (isStoryKind && !uploadedImage?.dataUrl && !mediaUrl.trim()) {
              const msg = 'សូម Upload រូបភាព ឬដាក់លីងរូបភាពសម្រាប់ផុស Story។';
              setPublishErr(msg);
              return;
            }
            if (isCtaKind && !ctaUrl.trim()) {
              const msg = 'សូមបញ្ចូលលីងគោលដៅ (Destination URL) សម្រាប់ប៊ូតុង CTA។';
              setPublishErr(msg);
              return;
            }

            setPublishing(true);
            const effectiveMedia = uploadedImage?.dataUrl || mediaUrl.trim();
            const publishKind =
              isLiveKind
                ? 'live'
                : isStoryKind
                ? 'story'
                : kind === 'video-cta'
                ? 'video-cta'
                : kind === 'photo-cta'
                ? 'photo-cta'
                : kind === 'instant-exp'
                ? 'instant-exp'
                : uploadedImage?.dataUrl || kind === 'photos'
                ? 'photo'
                : kind === 'reels'
                ? 'reels'
                : kind === 'videos'
                ? 'video'
                : 'text';

            const okPages: { pageName: string; postUrl: string; streamUrl?: string }[] = [];
            const errs: string[] = [];
            for (const page of targetPages) {
              if (!page.accessToken) {
                errs.push(`${page.name}: missing Page Access Token`);
                continue;
              }
              try {
                let data: { ok?: boolean; postUrl?: string; streamUrl?: string; error?: string };
                let okResp = false;

                // Direct local video file upload to graph-video.facebook.com
                if (isVideoKind && uploadedVideo) {
                  const check=await fetch('/api/subscription/check',{cache:'no-store',headers:{Authorization:'Bearer '+user?.token}});
                  if(!check.ok) throw Error(tr('សូមបន្តកញ្ចប់','Renew your subscription'));
                  const vForm = new FormData();
                  vForm.append('access_token', page.accessToken);
                  vForm.append('source', uploadedVideo, uploadedVideo.name);
                  if (caption.trim()) vForm.append('description', caption.trim());
                  if (kind === 'video-cta' && ctaUrl.trim()) {
                    vForm.append(
                      'call_to_action',
                      JSON.stringify({ type: ctaType, value: { link: ctaUrl.trim() } })
                    );
                  }
                  if (scheduledUnix) {
                    vForm.append('published', 'false');
                    vForm.append('scheduled_publish_time', String(scheduledUnix));
                  }
                  setUpload(0);
                  const vr = await transfer(vForm,setUpload,`https://graph-video.facebook.com/v21.0/${encodeURIComponent(page.id)}/videos`);
                  const vd = (await vr.json()) as { id?: string; error?: { message: string } };
                  okResp = vr.ok && Boolean(vd.id);
                  data = okResp
                    ? { ok: true, postUrl: `https://www.facebook.com/${page.id}/videos/${vd.id}` }
                    : { ok: false, error: vd.error?.message || 'Video upload failed.' };
                } else {
                  const res = await fetch('/api/publish-fb-page', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Authorization:'Bearer '+user?.token },
                    body: JSON.stringify({
                      pageId: page.id,
                      pageAccessToken: page.accessToken,
                      mode: publishKind,
                      caption: caption.trim(),
                      mediaUrl: effectiveMedia,
                      ...(isCtaKind ? { ctaType, ctaUrl: ctaUrl.trim() } : {}),
                      ...(headline.trim() ? { headline: headline.trim() } : {}),
                      ...(scheduledUnix ? { scheduledUnix } : {}),
                    }),
                  });
                  data = (await res.json()) as { ok?: boolean; postUrl?: string; streamUrl?: string; error?: string };
                  okResp = res.ok && Boolean(data.ok);
                }

                if (okResp && data.ok) {
                  const finalUrl = data.postUrl || `https://www.facebook.com/${page.id}`;
                  okPages.push({
                    pageName: page.name,
                    postUrl: finalUrl,
                    ...(data.streamUrl ? { streamUrl: data.streamUrl } : {}),
                  });
                  try {
                    const sessRaw = localStorage.getItem('pulsepost-session') || localStorage.getItem('pulsepost_session_v1');
                    const tok = sessRaw ? (JSON.parse(sessRaw) as { token?: string }).token : '';
                    if (tok) {
                      fetch('/api/posts/history', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
                        body: JSON.stringify({
                          pageName: page.name,
                          mode: modal.toolName,
                          caption: caption.trim(),
                          postUrl: finalUrl,
                          scheduledAt: scheduledUnix ? new Date(scheduledUnix * 1000).toISOString() : undefined,
                          status: scheduledUnix ? 'scheduled' : 'published',
                        }),
                      }).catch(() => {});
                    }
                  } catch {
                    // ignore
                  }
                } else {
                  errs.push(`${page.name}: ${data.error || 'Failed'}`);
                }
              } catch (err) {
                errs.push(`${page.name}: ${err instanceof Error ? err.message : 'Network error'}`);
              }
            }
            setUpload(null);
            setPublishing(false);
            if(okPages.length && !errs.length && key){
              edited.current=false;
              void draft(key,null).then(()=>status('')).catch(()=>status('Draft cleanup failed'));
            }
            if (okPages.length > 0) {
              setPublishDoneLinks(okPages);
              const names = okPages.map((p) => p.pageName).join(', ');
              onNotify(`${scheduledUnix?"Scheduled":"Published"}: ${names}!`);
            }
            if (errs.length > 0) {
              setPublishErr(errs.join(' | '));
            }
            return;
          }

          const targets = selectedPages.length ? selectedPages.join(', ') : modal.platform;
          onNotify(`Published "${modal.toolName}" to ${targets}!`);
          onClose();
        }}
        className="space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <button className="tf-primary rounded-xl px-3 py-2 text-white" type="button" data-preview onClick={()=>showPreview(!preview)}>{tr('មើលមុន','Live Preview')}</button>
          <span role="status">{saved}</span>
          {saved && <button type="button" onClick={async()=>{if(confirm(tr('លុបព្រាង?','Delete draft?'))){edited.current=false;await draft(key,null);status('')}}}>{tr('លុបព្រាង','Delete draft')}</button>}
        </div>
        {preview && <article className="space-y-2 rounded-2xl border border-slate-400/30 p-3 text-sm">
          <b>{selectedPages.join(' · ')||modal.platform}</b>
          <p className="whitespace-pre-wrap">{caption}</p>
          {isVideoKind && (videoSrc||mediaUrl) ? <video src={videoSrc||mediaUrl} controls className="max-h-60 w-full rounded-lg" preload="metadata"/> :
            (uploadedImage || (kind==='photos' && mediaUrl)) ? <img className="max-h-60 w-full object-contain" alt="" src={uploadedImage?.dataUrl || mediaUrl}/> : <p>{mediaUrl}</p>}
          <strong>{headline}</strong>{isCtaKind && <span> · {ctaType.replaceAll('_',' ')}</span>}
        </article>}
        {isVideoKind && <button type="button" disabled={publishing} className="w-full rounded-xl border-2 border-dashed border-blue-400/50 p-4 text-sm" onClick={()=>videoInputRef.current?.click()}
          onDragOver={e=>e.preventDefault()} onDrop={e=>{
            e.preventDefault();const file=e.dataTransfer.files[0];
            if(publishing || !file?.type.startsWith('video/'))return;
            edited.current=true;setUploadedVideo(file);setMediaUrl('');
          }}>{tr('ទម្លាក់វីដេអូនៅទីនេះ ឬចុចជ្រើសរើស','Drop video here or choose a file')}</button>}
        {(isLiveKind || kind === 'photo-cta' || kind === 'instant-exp') && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              {isLiveKind ? 'ចំណងជើង Live Stream (Title)' : 'ចំណងជើងបង្ហាញលើកាត (Headline)'}
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder={isLiveKind ? 'ឧ. Live លក់ផលិតផលពិសេសយប់នេះ!' : 'ឧ. បញ្ចុះតម្លៃពិសេស ៥០% ថ្ងៃនេះ!'}
              className="w-full rounded-xl border border-slate-900/10 bg-slate-100 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-400/15 dark:bg-[#090d19]"
            />
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            {isLiveKind ? 'ការពិពណ៌នា Live (Description)' : 'ខ្លឹមសារផុស (Caption)'}
          </label>
          <textarea
            rows={3}
            required={!uploadedImage && !uploadedVideo && !mediaUrl.trim() && !isLiveKind}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder={
              isStoryKind
                ? 'Story នឹងបង្ហាញរូបភាព ២៤ ម៉ោង (Caption ស្រេចចិត្ត)...'
                : 'សរសេរខ្លឹមសារផុស, Hashtags ឬសារផ្សព្វផ្សាយរបស់អ្នក...'
            }
            className="w-full rounded-xl border border-slate-900/10 bg-slate-100 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-400/15 dark:bg-[#090d19]"
          />
        </div>

        {!isLiveKind && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              {isVideoKind
                ? 'វីដេអូ (បិទភ្ជាប់លីង MP4 ឬ Upload ពីឧបករណ៍)'
                : 'រូបភាព ឬលីង (Upload ពីឧបករណ៍ ឬបិទភ្ជាប់លីង)'}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={mediaUrl}
                onChange={(e) => {
                  setMediaUrl(e.target.value);
                  if (e.target.value.trim()) {
                    setUploadedImage(null);
                    setUploadedVideo(null);
                  }
                }}
                placeholder={isVideoKind ? 'https://... លីងវីដេអូ (.mp4)' : 'https://... លីងរូបភាព ឬវេបសាយ'}
                className="min-w-0 flex-1 rounded-xl border border-slate-900/10 bg-slate-100 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-400/15 dark:bg-[#090d19]"
              />
              {isVideoKind ? (
                <>
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      setUploadedVideo(file);
                      setMediaUrl('');
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-indigo-500/35 bg-indigo-500/15 px-3 py-2.5 text-xs font-extrabold text-indigo-600 transition hover:bg-indigo-500/25 dark:text-indigo-300"
                  >
                    <Film className="h-4 w-4" />
                    <span>Upload វីដេអូ</span>
                  </button>
                </>
              ) : (
                <>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      if (file.size > 8 * 1024 * 1024) {
                        onNotify('រូបភាពធំពេក (សូមជ្រើសក្រោម 8MB)។');
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => {
                        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
                        if (dataUrl) {
                          setUploadedImage({ dataUrl, name: file.name });
                          setMediaUrl('');
                        }
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-indigo-500/35 bg-indigo-500/15 px-3 py-2.5 text-xs font-extrabold text-indigo-600 transition hover:bg-indigo-500/25 dark:text-indigo-300"
                  >
                    <ImagePlus className="h-4 w-4" />
                    <span>Upload រូបភាព</span>
                  </button>
                </>
              )}
            </div>
            {uploadedImage && (
              <div className="mt-2.5 flex items-center gap-3 rounded-xl border border-slate-900/10 bg-slate-100/80 p-2 dark:border-white/10 dark:bg-white/[0.04]">
                <img
                  src={uploadedImage.dataUrl}
                  alt={uploadedImage.name}
                  className="h-14 w-14 rounded-lg border border-white/10 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">{uploadedImage.name}</p>
                  <p className="text-[11px] font-semibold text-emerald-500">✓ រួចរាល់សម្រាប់ផុស</p>
                </div>
                <button
                  type="button"
                  onClick={() => setUploadedImage(null)}
                  title="លុបរូបភាព"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            {uploadedVideo && (
              <div className="mt-2.5 flex items-center gap-3 rounded-xl border border-slate-900/10 bg-slate-100/80 p-2.5 dark:border-white/10 dark:bg-white/[0.04]">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-400">
                  <Film className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">{uploadedVideo.name}</p>
                  <p className="text-[11px] font-semibold text-emerald-500">
                    ✓ {(uploadedVideo.size / (1024 * 1024)).toFixed(1)} MB — រួចរាល់សម្រាប់ផុស
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setUploadedVideo(null)}
                  title="លុបវីដេអូ"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {isCtaKind && (
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-900/10 bg-slate-50 p-3 sm:grid-cols-2 dark:border-white/10 dark:bg-white/[0.03]">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                ប៊ូតុង CTA
              </label>
              <select
                value={ctaType}
                onChange={(e) => setCtaType(e.target.value)}
                className="w-full rounded-lg border border-slate-900/10 bg-white px-2.5 py-2 text-xs font-semibold outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-[#0d1221]"
              >
                <option value="LEARN_MORE">ស្វែងយល់បន្ថែម (Learn More)</option>
                <option value="SHOP_NOW">ទិញឥឡូវ (Shop Now)</option>
                <option value="SEND_MESSAGE">ផ្ញើសារ (Send Message)</option>
                <option value="SIGN_UP">ចុះឈ្មោះ (Sign Up)</option>
                <option value="WATCH_MORE">មើលបន្ថែម (Watch More)</option>
                <option value="LIKE_PAGE">Like ផេក (Like Page)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                លីងគោលដៅ (Destination URL)
              </label>
              <input
                type="url"
                required
                value={ctaUrl}
                onChange={(e) => setCtaUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-900/10 bg-white px-2.5 py-2 text-xs outline-none focus:border-indigo-500 dark:border-white/15 dark:bg-[#0d1221]"
              />
            </div>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            ជ្រើសរើសផេកគោលដៅ
          </label>
          {!fbConnection ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-blue-500/45 bg-blue-500/[0.07] p-3.5">
              <div className="text-xs text-slate-600 dark:text-slate-300">
                <strong className="block text-slate-900 dark:text-white">សូមភ្ជាប់ Facebook ជាមុនសិន</strong>
                ភ្ជាប់គណនី Facebook ដើម្បីទាញបញ្ជីផេកសម្រាប់ផុស។
              </div>
              <button
                type="button"
                onClick={onOpenConnectFb}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1877F2] px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-blue-600/25 hover:bg-[#166fe5]"
              >
                <Facebook className="h-3.5 w-3.5" />
                <span>ភ្ជាប់ Facebook</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {fbPages.map((p) => (
                <label
                  key={p.id}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-900/10 bg-slate-900/[0.03] px-3 py-2.5 text-sm dark:border-slate-400/15 dark:bg-white/[0.03]"
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={selectedPages.includes(p.name)}
                      onChange={() => togglePage(p.name)}
                      className="accent-indigo-500"
                    />
                    <strong className="font-semibold">{p.name}</strong>
                  </span>
                  <span className="text-xs text-slate-500">{p.followers}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {modal.platform === 'Facebook Pages' && !isLiveKind && !isStoryKind && (
          <div className="space-y-2 rounded-xl border border-slate-900/10 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <CalendarClock className="h-3.5 w-3.5 text-blue-500" />
                ពេលវេលាផុស
              </span>
              <div className="inline-flex rounded-lg border border-slate-900/10 bg-white p-0.5 text-[11px] font-bold dark:border-white/10 dark:bg-[#0d1221]">
                <button
                  type="button"
                  onClick={() => setPublishMode('now')}
                  className={`rounded-md px-2.5 py-1 transition ${
                    publishMode === 'now'
                      ? 'bg-gradient-to-r from-[#2563eb] to-[#f43f5e] text-white'
                      : 'text-slate-500'
                  }`}
                >
                  ផុសឥឡូវ
                </button>
                <button
                  type="button"
                  onClick={() => setPublishMode('schedule')}
                  className={`rounded-md px-2.5 py-1 transition ${
                    publishMode === 'schedule'
                      ? 'bg-gradient-to-r from-[#2563eb] to-[#f43f5e] text-white'
                      : 'text-slate-500'
                  }`}
                >
                  កំណត់ម៉ោង
                </button>
              </div>
            </div>
            {publishMode === 'schedule' && (
              <input
                type="datetime-local"
                value={scheduleAt}
                onChange={(e) => setScheduleAt(e.target.value)}
                className="w-full rounded-lg border border-slate-900/15 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#0d1221]"
              />
            )}
          </div>
        )}

        {publishMode==="schedule" && !isLiveKind && !isStoryKind && <small>{Intl.DateTimeFormat().resolvedOptions().timeZone}</small>}
        {publishing && upload!==null && <div role="status">Upload {upload}%<progress className="w-full" value={upload} max={100}/></div>}
        {publishing && (
          <div className="flex items-center gap-2.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>កំពុងដំណើរការផុសចូលផេក Facebook...</span>
          </div>
        )}

        {publishDoneLinks.length > 0 && !publishing && (
          <div className="tf-success space-y-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-xs">
            <div className="flex items-center gap-2 font-bold text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>{publishMode === 'schedule' ? 'បានកំណត់ម៉ោងផុសជោគជ័យ!' : 'បានផុសចូលផេក Facebook រួចរាល់!'}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {publishDoneLinks.map((item) => (
                <div key={`${item.pageName}-${item.postUrl}`} className="w-full space-y-1.5">
                  <a
                    href={item.postUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-500"
                  >
                    មើលលើផេក {item.pageName} →
                  </a>
                  {item.streamUrl && (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-black/20 p-2 text-[11px]">
                      <Radio className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                      <span className="min-w-0 flex-1 truncate font-mono text-slate-200">{item.streamUrl}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(item.streamUrl || '');
                          onNotify('បានចម្លង RTMP Stream URL!');
                        }}
                        className="inline-flex shrink-0 items-center gap-1 rounded bg-white/10 px-2 py-1 font-bold text-white hover:bg-white/20"
                      >
                        <Copy className="h-3 w-3" />
                        <span>Copy RTMP</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {publishErr && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
            {publishErr}
          </div>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-400/30 px-4 py-2 text-xs font-semibold hover:bg-slate-500/10"
            >
              {publishDoneLinks.length > 0 ? 'រួចរាល់' : 'បោះបង់'}
            </button>
            <button
              type="submit"
              disabled={publishing}
              className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white shadow-lg transition disabled:opacity-60 ${
                publishDoneLinks.length > 0
                  ? 'bg-emerald-600 shadow-emerald-600/30 hover:bg-emerald-500'
                  : 'bg-gradient-to-r from-[#0a2a9c] via-indigo-600 to-[#dc0e28] shadow-indigo-500/30 hover:brightness-110'
              }`}
            >
              {publishing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>កំពុងដំណើរការ...</span>
                </>
              ) : publishDoneLinks.length > 0 ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>បានផុសរួចរាល់ ✓</span>
                </>
              ) : isLiveKind ? (
                <span>បង្កើត RTMP Live Stream</span>
              ) : publishMode === 'schedule' && !isStoryKind ? (
                <span>កំណត់ម៉ោងផុស</span>
              ) : (
                <span>ផុសឥឡូវនេះ</span>
              )}
            </button>
        </div>
      </form>
    );
  } else if (modal.kind === 'delete-posts') {
    eyebrow = 'BULK CLEANUP UTILITY';
    title = 'Delete Posts Across Pages';
    content = (
      <div className="space-y-4">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Select a connected page and filter criteria to safely batch-remove expired promo posts.
        </p>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Target Page</label>
          <select className="w-full rounded-xl border border-slate-900/10 bg-slate-100 px-3 py-2.5 text-sm dark:border-slate-400/15 dark:bg-[#090d19]">
            {fbPages.map((p) => (
              <option key={p.id}>
                {p.name} ({p.followers})
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Older Than</label>
            <select className="w-full rounded-xl border border-slate-900/10 bg-slate-100 px-3 py-2.5 text-sm dark:border-slate-400/15 dark:bg-[#090d19]">
              <option>30 days</option>
              <option>90 days</option>
              <option>6 months</option>
              <option>1 year</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Post Type</label>
            <select className="w-full rounded-xl border border-slate-900/10 bg-slate-100 px-3 py-2.5 text-sm dark:border-slate-400/15 dark:bg-[#090d19]">
              <option>All Post Types</option>
              <option>Links & Text Only</option>
              <option>Photos Only</option>
              <option>Videos & Reels</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-400/30 px-4 py-2 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onNotify('Cleanup scan queued — 12 expired posts matched.');
              onClose();
            }}
            className="rounded-full bg-gradient-to-r from-rose-500 to-pink-600 px-5 py-2 text-xs font-semibold text-white shadow-lg shadow-rose-500/30"
          >
            Scan & Clean Posts
          </button>
        </div>
      </div>
    );
  } else if (modal.kind === 'fb-accounts') {
    eyebrow = 'CONNECTED CHANNELS';
    title = 'Facebook Accounts & Pages';
    content = (
      <div className="space-y-4">
        <div className="space-y-2">
          {fbPages.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-xl border border-slate-900/10 bg-slate-900/[0.03] px-3.5 py-3 dark:border-slate-400/15 dark:bg-white/[0.03]"
            >
              <div>
                <div className="text-sm font-semibold">{p.name}</div>
                <div className="text-xs text-slate-500">{p.followers} followers</div>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-500">
                {p.status}
              </span>
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} className="rounded-full border border-slate-400/30 px-4 py-2 text-xs font-semibold">
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onNotify('Facebook OAuth dialog ready (demo mode)');
              onClose();
            }}
            className="rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 px-5 py-2 text-xs font-semibold text-white"
          >
            + Connect Another Page
          </button>
        </div>
      </div>
    );
  } else if (modal.kind === 'account') {
    eyebrow = 'គណនី & ការណែនាំមិត្តភក្ដិ';
    title = 'គណនីរបស់ខ្ញុំ (My Account)';
    const myRefCode = user?.referralCode || 'TF-USER';
    const inviteUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://tubeflow.space'}/?ref=${myRefCode}`;
    content = (
      <div className="space-y-4">
        {/* Referral Bonus Card */}
        {user && (
          <div className="rounded-2xl border border-blue-500/25 bg-gradient-to-br from-blue-500/[0.08] to-indigo-500/[0.05] p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-[#1877F2] dark:text-blue-400">
                  🎁 ណែនាំមិត្តភក្ដិ — ទទួល +7 ថ្ងៃ Free!
                </div>
                <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                  មិត្តភក្ដិចុះឈ្មោះតាមលីងរបស់អ្នក ហើយទិញកញ្ចប់ → អ្នកទទួលបាន <strong>+7 ថ្ងៃ Free</strong> ដោយស្វ័យប្រវត្តិ!
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-slate-900/10 bg-white/80 px-3 py-2 dark:border-white/10 dark:bg-[#090d19]">
                <div className="text-[10px] font-bold text-slate-400">មិត្តភក្ដិបានណែនាំ</div>
                <div className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                  {user.referralCount || 0} នាក់
                </div>
              </div>
              <div className="rounded-xl border border-slate-900/10 bg-white/80 px-3 py-2 dark:border-white/10 dark:bg-[#090d19]">
                <div className="text-[10px] font-bold text-slate-400">ថ្ងៃ Free ទទួលបាន</div>
                <div className="font-display text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                  +{user.referralBonusDays || 0} ថ្ងៃ
                </div>
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={inviteUrl}
                className="min-w-0 flex-1 rounded-xl border border-slate-900/10 bg-white px-3 py-2 font-mono text-[11px] text-slate-700 outline-none dark:border-white/10 dark:bg-[#090d19] dark:text-slate-200"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(inviteUrl);
                  onNotify(`បានចម្លងលីងណែនាំ (${myRefCode}) រួចរាល់!`);
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#1877F2] px-3 py-2 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#166fe5]"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy លីង</span>
              </button>
            </div>
            <div className="mt-1.5 text-[10.5px] font-semibold text-slate-500">
              កូដណែនាំរបស់អ្នក៖ <strong className="font-mono text-slate-800 dark:text-white">{myRefCode}</strong>
            </div>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">ឈ្មោះពេញ</label>
          <input
            type="text"
            defaultValue={user?.name ?? 'Guest User'}
            className="w-full rounded-xl border border-slate-900/10 bg-slate-100 px-3.5 py-2.5 text-sm dark:border-slate-400/15 dark:bg-[#090d19]"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">អ៊ីមែល</label>
          <input
            type="email"
            defaultValue={user?.email ?? 'guest@tubeflow.space'}
            className="w-full rounded-xl border border-slate-900/10 bg-slate-100 px-3.5 py-2.5 text-sm dark:border-slate-400/15 dark:bg-[#090d19]"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">ល្វែងម៉ោង (Timezone)</label>
          <select className="w-full rounded-xl border border-slate-900/10 bg-slate-100 px-3.5 py-2.5 text-sm dark:border-slate-400/15 dark:bg-[#090d19]">
            <option>Asia/Phnom_Penh (GMT+7)</option>
            <option>Asia/Bangkok (GMT+7)</option>
            <option>UTC (GMT+0)</option>
          </select>
        </div>
        <div className="flex justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} className="rounded-full border border-slate-400/30 px-4 py-2 text-xs font-semibold">
            បិទ
          </button>
          <button
            type="button"
            onClick={() => {
              onNotify('បានរក្សាទុកព័ត៌មានគណនី!');
              onClose();
            }}
            className="rounded-full bg-[#1877F2] px-5 py-2 text-xs font-semibold text-white hover:bg-[#166fe5]"
          >
            រក្សាទុក
          </button>
        </div>
      </div>
    );
  } else if (modal.kind === 'configurations') {
    eyebrow = 'STUDIO PREFERENCES';
    title = 'Configurations';
    content = (
      <div className="space-y-4">
        <div className="space-y-2">
          {[
            'Auto-watermark cloned videos',
            'Smart anti-duplicate hash encoding',
            'Send Telegram alerts on publish failure',
          ].map((label) => (
            <label
              key={label}
              className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-900/10 bg-slate-900/[0.03] px-3.5 py-3 text-sm dark:border-slate-400/15 dark:bg-white/[0.03]"
            >
              <span>{label}</span>
              <input type="checkbox" defaultChecked className="accent-indigo-500" />
            </label>
          ))}
        </div>
        <div className="flex justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} className="rounded-full border border-slate-400/30 px-4 py-2 text-xs font-semibold">
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onNotify('Studio configurations saved!');
              onClose();
            }}
            className="rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 px-5 py-2 text-xs font-semibold text-white"
          >
            Save Preferences
          </button>
        </div>
      </div>
    );
  } else if (modal.kind === 'legal') {
    eyebrow = 'LEGAL';
    title = modal.title;
    content = <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{modal.content}</p>;
  }

  return (
    <div
      className="tf-overlay fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="tf-dialog tf-settings animate-fade-up max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-900/15 bg-white p-6 shadow-2xl dark:border-slate-400/20 dark:bg-[#101728]">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold tracking-widest text-indigo-500">{eyebrow}</span>
            <h3 className="font-display mt-0.5 text-xl font-bold text-slate-900 dark:text-white">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-400/20 text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {content}
      </div>
    </div>
  );
};

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onSelectTool: (toolName: string, platform: string) => void;
  onSelectTab: (tab: TabId) => void;
  onOpenModal: (modal: ModalState) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  onSelectTool,
  onSelectTab,
  onOpenModal,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  if (!open) return null;

  const entries: { label: string; group: string; action: () => void }[] = [
    ...PAGE_TOOLS.map((t) => ({
      label: t.name,
      group: 'Facebook Pages',
      action: () => onSelectTool(t.name, 'Facebook Pages'),
    })),
    ...SOCIAL_PLATFORMS.flatMap((p) =>
      p.actions.map((a) => ({
        label: a.toolName,
        group: p.name,
        action: () => onSelectTool(a.toolName, p.name),
      }))
    ),
    { label: 'Delete Posts', group: 'More Tools', action: () => onOpenModal({ kind: 'delete-posts' }) },
    { label: 'Auto Reply Comments', group: 'More Tools', action: () => onOpenModal({ kind: 'auto-reply' }) },
    { label: 'Pricing Plans', group: 'Navigation', action: () => onSelectTab('pricing') },
    { label: 'Contact Support', group: 'Navigation', action: () => onSelectTab('contact') },
  ];

  const q = query.trim().toLowerCase();
  const filtered = entries.filter(
    (e) => e.label.toLowerCase().includes(q) || e.group.toLowerCase().includes(q)
  );

  return (
    <div
      className="tf-overlay fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="tf-dialog tf-settings animate-fade-up w-full max-w-lg overflow-hidden rounded-2xl border border-slate-900/15 bg-white shadow-2xl dark:border-slate-400/20 dark:bg-[#101728]">
        <div className="flex items-center gap-3 border-b border-slate-900/10 px-4 py-3.5 dark:border-slate-400/15">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any publishing tool, platform, or page..."
            className="flex-1 bg-transparent text-sm outline-none"
          />
          <kbd className="rounded border border-slate-400/25 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
            ESC
          </kbd>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.map((item) => (
            <button
              key={`${item.group}-${item.label}`}
              type="button"
              onClick={() => {
                onClose();
                item.action();
              }}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition hover:bg-indigo-500/15"
            >
              <span className="font-medium">{item.label}</span>
              <span className="text-xs text-slate-500">{item.group}</span>
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="py-8 text-center text-sm text-slate-500">No matching tools found.</div>
          )}
        </div>
      </div>
    </div>
  );
};
