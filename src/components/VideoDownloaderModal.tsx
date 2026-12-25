import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Layers,
  Loader2,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import type { FacebookConnection } from '../types';

interface VideoDownloaderModalProps {
  token?:string;
  open: boolean;
  onClose: () => void;
  fbConnection: FacebookConnection | null;
  onOpenPostPEWithUrl?: () => void;
  onNotify: (msg: string) => void;
}

interface ResolvedResult {
  mediaKind: 'video' | 'image';
  title: string;
  caption: string;
  platform: string;
  streamProxyUrl: string;
  thumbProxyUrl: string;
}

export const VideoDownloaderModal: React.FC<VideoDownloaderModalProps> = ({
  open,
  token,
  onClose,
  fbConnection,
  onOpenPostPEWithUrl,
  onNotify,
}) => {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ResolvedResult | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);

  if (!open) return null;

  const handleResolve = async (targetUrl?: string) => {
    const clean = (targetUrl ?? url).trim();
    if (!clean || !/^https?:\/\//i.test(clean)) {
      setError('សូមបិទភ្ជាប់លីងវីដេអូ Facebook, TikTok, ឬ YouTube ឱ្យបានត្រឹមត្រូវ។');
      return;
    }
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const r = await fetch('/api/resolve-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization:'Bearer '+token },
        body: JSON.stringify({
          url: clean,
          fbPages: (fbConnection?.pages || [])
            .filter((p) => Boolean(p.accessToken))
            .map((p) => ({ id: p.id, accessToken: p.accessToken })),
        }),
      });
      const rawText = await r.text();
      let d: {
        ok?: boolean;
        error?: string;
        mediaKind?: 'video' | 'image';
        title?: string;
        caption?: string;
        description?: string;
        platform?: string;
        streamProxyUrl?: string;
        thumbProxyUrl?: string;
      } = {};
      try {
        d = JSON.parse(rawText);
      } catch {
        setError('Server កំពុងមមាញឹក ឬទាញលីងនេះយូរពេក (Timeout) — សូមសាកល្បងម្ដងទៀត!');
        return;
      }
      if (!r.ok || !d.ok) {
        setError(d.error || 'មិនអាចទាញវីដេអូពីលីងនេះបានទេ។');
        return;
      }
      setResult({
        mediaKind: d.mediaKind === 'image' ? 'image' : 'video',
        title: d.title || 'TubeFlow Video',
        caption: (d.caption || d.description || '').trim(),
        platform: d.platform || 'Social',
        streamProxyUrl: d.streamProxyUrl || '',
        thumbProxyUrl: d.thumbProxyUrl || '',
      });
      onNotify('ទាញវីដេអូបានសម្រេច! អាចចុច Download ឥឡូវនេះ ✅');
    } catch {
      setError('មានបញ្ហាការតភ្ជាប់ទៅ Server សូមព្យាយាមម្ដងទៀត។');
    } finally {
      setLoading(false);
    }
  };

  const withDownloadFlag = (src: string) => {
    if (!src) return '';
    return src.includes('?') ? `${src}&download=1` : `${src}?download=1`;
  };

  return (
    <div
      className="tf-overlay fixed inset-0 z-[70] flex items-end justify-center overflow-y-auto bg-slate-950/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="tf-dialog tf-download animate-fade-up relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] border border-slate-200/80 bg-white shadow-2xl sm:rounded-[26px] dark:border-slate-700/70 dark:bg-[#111827]">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-600" />

        {/* Header */}
        <div className="tf-toolbar flex items-center justify-between gap-3 border-b border-slate-900/10 px-5 py-4 dark:border-white/10">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#2563eb] text-white shadow-md">
              <Download className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
                ដោនឡូតវីដេអូ (FB / TikTok / Instagram)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ទាញវីដេអូ HD មានសម្លេងពេញលេញ • គ្មាន Logo TikTok • ចម្លង Caption អូតូ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-900/10 bg-slate-100 text-slate-500 hover:text-slate-900 dark:border-white/15 dark:bg-white/10 dark:text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {/* Supported Platforms Badges */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            <span className="rounded-lg bg-blue-500/12 px-2.5 py-1 text-blue-600 dark:text-blue-300">
              Facebook Video / Reel
            </span>
            <span className="rounded-lg bg-slate-500/12 px-2.5 py-1 text-slate-700 dark:text-slate-200">
              TikTok (គ្មាន Watermark)
            </span>
            <span className="rounded-lg bg-slate-500/12 px-2.5 py-1 text-slate-700 dark:text-slate-200">
              Instagram (Reel / Post)
            </span>
            <span className="rounded-lg bg-slate-500/12 px-2.5 py-1 text-slate-700 dark:text-slate-200">
              YouTube / Shorts
            </span>
          </div>

          {/* URL Input */}
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onPaste={(e) => {
                const pasted = e.clipboardData.getData('text').trim();
                if (/^https?:\/\//i.test(pasted)) {
                  setTimeout(() => handleResolve(pasted), 60);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleResolve();
                }
              }}
              placeholder="បិទភ្ជាប់លីងវីដេអូ Facebook, TikTok, Instagram ឬ YouTube..."
              className="flex-1 rounded-xl border border-slate-900/15 bg-slate-100 px-3.5 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#090d19] dark:text-white"
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => handleResolve()}
              className="btn-3d inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1877F2] to-[#0b5ed7] px-4 py-2.5 text-xs font-extrabold text-white disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              <span>{loading ? 'កំពុងទាញ...' : 'ទាញវីដេអូ'}</span>
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}

          {loading && (
            <div className="animate-pulse space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-700/60 dark:bg-white/[0.03]">
              <div className="h-44 w-full rounded-xl bg-slate-200/80 dark:bg-slate-700/50" />
              <div className="space-y-2">
                <div className="h-3 w-3/4 rounded-full bg-slate-200 dark:bg-slate-700/60" />
                <div className="h-3 w-1/2 rounded-full bg-slate-200 dark:bg-slate-700/60" />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="h-9 rounded-xl bg-slate-200 dark:bg-slate-700/60" />
                <div className="h-9 rounded-xl bg-slate-200 dark:bg-slate-700/60" />
              </div>
              <div className="text-center text-[11px] font-bold text-[#1877F2]">
                កំពុងដំណើរការទាញវីដេអូ HD + សម្លេង...
              </div>
            </div>
          )}

          {result && (
            <div className="card-3d animate-fade-up space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4 dark:border-slate-700/60 dark:bg-white/[0.03]">
              {/* Preview */}
              {result.mediaKind === 'video' && result.streamProxyUrl ? (
                <div className="overflow-hidden rounded-xl bg-black">
                  <video
                    src={result.streamProxyUrl}
                    poster={result.thumbProxyUrl || undefined}
                    controls
                    playsInline
                    className="max-h-72 w-full object-contain"
                  />
                </div>
              ) : result.thumbProxyUrl ? (
                <img
                  src={result.thumbProxyUrl}
                  alt={result.title}
                  className="max-h-72 w-full rounded-xl object-contain bg-black"
                />
              ) : null}

              {/* Caption Box + Copy */}
              {result.caption && (
                <div className="rounded-xl border border-slate-900/10 bg-white p-3 dark:border-white/10 dark:bg-[#090d19]">
                  <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-500">
                    <span>ខ្លឹមសារដើម (Caption)</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(result.caption);
                        setCopiedCaption(true);
                        onNotify('បានចម្លង Caption រួចរាល់!');
                        setTimeout(() => setCopiedCaption(false), 1800);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-500/12 px-2 py-1 text-[10.5px] font-bold text-blue-600 dark:text-blue-300"
                    >
                      {copiedCaption ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      <span>{copiedCaption ? 'បានចម្លង' : 'Copy Caption'}</span>
                    </button>
                  </div>
                  <p className="line-clamp-3 text-xs whitespace-pre-line text-slate-700 dark:text-slate-200">
                    {result.caption}
                  </p>
                </div>
              )}

              {/* Download Action Buttons */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {result.streamProxyUrl && (
                  <a
                    href={withDownloadFlag(result.streamProxyUrl)}
                    download={`tubeflow-${Date.now()}.mp4`}
                    onClick={() => onNotify('កំពុងចាប់ផ្ដើមដោនឡូត MP4...')}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563eb] py-3 text-xs font-extrabold text-white shadow-md hover:bg-[#1d4ed8]"
                  >
                    <Video className="h-4 w-4" />
                    <span>ដោនឡូតវីដេអូ MP4 (HD)</span>
                  </a>
                )}
                {result.thumbProxyUrl && (
                  <a
                    href={withDownloadFlag(result.thumbProxyUrl)}
                    download={`tubeflow-thumb-${Date.now()}.jpg`}
                    onClick={() => onNotify('កំពុងដោនឡូតរូបភាព Thumbnail...')}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-900/15 bg-white py-3 text-xs font-bold text-slate-800 hover:border-blue-500 dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
                  >
                    <ImageIcon className="h-4 w-4" />
                    <span>ដោនឡូតរូបភាព (JPG)</span>
                  </a>
                )}
              </div>

              {onOpenPostPEWithUrl && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPostPEWithUrl();
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 py-2.5 text-xs font-bold text-blue-600 hover:bg-blue-500/20 dark:text-blue-300"
                >
                  <Layers className="h-4 w-4" />
                  <span>បើកផ្ទាំងផុស Post PE ឥឡូវ →</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
