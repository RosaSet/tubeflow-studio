type Member = { role: string; paid: boolean; paidUntil?: string | null };

export const DAY = 86_400_000;

export function active(member: Member | null | undefined, now = Date.now()) {
  return !!member && (member.role === 'admin' ||
    (member.paid && Date.parse(member.paidUntil || '') > now));
}

export function expiresAfter(member: Member & {planTier?: string}, tier: string, days: number, now = Date.now()) {
  const base = active(member, now) && member.role !== 'admin' && member.planTier === tier
    ? Date.parse(member.paidUntil!) : now;
  return new Date(base + days * DAY).toISOString();
}

export function remaining(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60, seconds % 60].map(n => String(n).padStart(2, '0'));
}
