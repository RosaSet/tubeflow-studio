export interface StoredAutoReplyRule {
  id: string;
  userId: string;
  pageId: string;
  pageName: string;
  pageAccessToken: string;
  postId: string;
  postPreview: string;
  replyMessage: string;
  delaySeconds: number;
  replyAll: boolean;
  keywords: string;
  autoLike?: boolean;
  autoInbox?: boolean;
  inboxMessage?: string;
  active: boolean;
  repliedCommentIds: string[];
  repliedCount: number;
  lastCheckedAt?: string;
  lastError?: string;
  createdAt: string;
}

interface GraphComment {
  id: string;
  message?: string;
  created_time?: string;
  from?: { id?: string; name?: string };
}

export async function processSingleAutoReplyRule(rule: StoredAutoReplyRule, allowed: () => boolean): Promise<{
  changed: boolean;
  repliedNow: number;
  error?: string;
}> {
  if (!allowed() || !rule.active || !rule.pageAccessToken || !rule.postId || !rule.replyMessage.trim()) {
    return { changed: false, repliedNow: 0 };
  }

  let changed = false;
  let repliedNow = 0;
  try {
    let targetPostIds: string[] = [rule.postId];
    if (rule.postId === 'ALL_POSTS') {
      const postsUrl =
        `https://graph.facebook.com/v21.0/${encodeURIComponent(rule.pageId)}/posts` +
        `?fields=id&limit=15&access_token=${encodeURIComponent(rule.pageAccessToken)}`;
      const pr = await fetch(postsUrl);
      const pData = (await pr.json()) as { data?: { id: string }[]; error?: { message?: string } };
      if (!pr.ok || !Array.isArray(pData.data)) {
        rule.lastCheckedAt = new Date().toISOString();
        rule.lastError = pData.error?.message || `Graph API ${pr.status}`;
        return { changed: true, repliedNow: 0, error: rule.lastError };
      }
      targetPostIds = pData.data.map((p) => p.id).filter(Boolean);
      if (targetPostIds.length === 0) {
        rule.lastCheckedAt = new Date().toISOString();
        return { changed: false, repliedNow: 0 };
      }
    }

    const allComments: GraphComment[] = [];
    for (const pid of targetPostIds) {
      if (!allowed()) break;
      const url =
        `https://graph.facebook.com/v21.0/${encodeURIComponent(pid)}/comments` +
        `?fields=id,message,from,created_time&order=chronological&limit=50` +
        `&access_token=${encodeURIComponent(rule.pageAccessToken)}`;
      const r = await fetch(url);
      const data = (await r.json()) as { data?: GraphComment[]; error?: { message?: string } };
      rule.lastCheckedAt = new Date().toISOString();

      if (!r.ok || !Array.isArray(data.data)) {
        const rawMsg = data.error?.message || `Graph API ${r.status}`;
        if (rawMsg.includes('pages_read_user_content') || rawMsg.includes('pages_manage_engagement') || rawMsg.includes('(#10)')) {
          rule.lastError = `ខ្វះសិទ្ធិ Facebook (pages_read_user_content / pages_manage_engagement) — សូមបើកសិទ្ធិនេះក្នុង Meta App រួចភ្ជាប់ Facebook ឡើងវិញម្ដងទៀត (${rawMsg})`;
        } else {
          rule.lastError = rawMsg;
        }
        return { changed: true, repliedNow: repliedNow, error: rule.lastError };
      }
      allComments.push(...data.data);
    }

    if (rule.lastError) {
      rule.lastError = undefined;
      changed = true;
    }

    const seen = new Set(rule.repliedCommentIds || []);
    const nowMs = Date.now();
    const delayMs = Math.max(0, Number(rule.delaySeconds) || 0) * 1000;
    const kwList = (rule.keywords || '')
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);

    for (const c of allComments) {
      if (!allowed()) break;
      if (!c.id || seen.has(c.id)) continue;
      // Skip comments authored by the Page itself
      if (c.from?.id && c.from.id === rule.pageId) {
        seen.add(c.id);
        changed = true;
        continue;
      }

      const createdMs = c.created_time ? new Date(c.created_time).getTime() : nowMs;
      if (!Number.isNaN(createdMs) && nowMs - createdMs < delayMs) {
        // Wait until user's custom delay has elapsed
        continue;
      }

      if (!rule.replyAll && kwList.length > 0) {
        const msgLower = (c.message || '').toLowerCase();
        const matched = kwList.some((kw) => msgLower.includes(kw));
        if (!matched) continue;
      }

      const commenterName = c.from?.name || 'បង';
      const finalMsg = rule.replyMessage.replace(/\{name\}/gi, commenterName);

      const params = new URLSearchParams();
      params.set('access_token', rule.pageAccessToken);
      params.set('message', finalMsg);

      const postRes = await fetch(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(c.id)}/comments`,
        { method: 'POST', body: params }
      );
      const postJson = (await postRes.json()) as { id?: string; error?: { message?: string } };
      if (postRes.ok && postJson.id) {
        seen.add(c.id);
        rule.repliedCount = (rule.repliedCount || 0) + 1;
        repliedNow += 1;
        changed = true;

        // Optional: Auto Love (❤️) reaction on the comment (with fallback to /likes)
        if (allowed() && rule.autoLike) {
          try {
            const reactParams = new URLSearchParams();
            reactParams.set('access_token', rule.pageAccessToken);
            reactParams.set('type', 'LOVE');
            const reactRes = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(c.id)}/reactions`, {
              method: 'POST',
              body: reactParams,
            });
            if (!reactRes.ok) {
              const likeParams = new URLSearchParams();
              likeParams.set('access_token', rule.pageAccessToken);
              await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(c.id)}/likes`, {
                method: 'POST',
                body: likeParams,
              }).catch(() => {});
            }
          } catch {
            // Non-fatal
          }
        }

        // Optional: Auto Inbox (Private Reply to Messenger)
        if (allowed() && rule.autoInbox && rule.inboxMessage?.trim()) {
          const inboxParams = new URLSearchParams();
          inboxParams.set('access_token', rule.pageAccessToken);
          inboxParams.set('message', rule.inboxMessage.replace(/\{name\}/gi, commenterName));
          await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(c.id)}/private_replies`, {
            method: 'POST',
            body: inboxParams,
          }).catch(() => {});
        }
      } else if (postJson.error?.message) {
        const msg = postJson.error.message;
        const isAuthOrPerm =
          msg.includes('(#10)') ||
          msg.includes('(#190)') ||
          msg.includes('pages_read_user_content') ||
          msg.includes('pages_manage_engagement') ||
          msg.toLowerCase().includes('session has expired');
        if (isAuthOrPerm) {
          rule.lastError = msg;
          changed = true;
        } else {
          // Single unreplyable/deleted/restricted comment — mark seen so we don't loop on it
          seen.add(c.id);
          changed = true;
        }
      }
    }

    if (repliedNow > 0 && rule.lastError) {
      rule.lastError = undefined;
      changed = true;
    }

    if (changed) {
      const arr = Array.from(seen);
      rule.repliedCommentIds = arr.length > 500 ? arr.slice(arr.length - 500) : arr;
    }
    return { changed, repliedNow, error: rule.lastError };
  } catch (err) {
    rule.lastError = err instanceof Error ? err.message : 'Auto-reply check failed';
    return { changed: true, repliedNow: 0, error: rule.lastError };
  }
}
