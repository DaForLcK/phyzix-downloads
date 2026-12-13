import type { LearningDB } from './learning';

type RatingPair = { host_before: number; guest_before: number };
type RatingRecord = RatingPair & { host_delta: number; control_key: string };
type RatingMatch = {
  code: string;
  revision: number;
  controlKey: string;
  hostId: string;
  guestId: string;
  hostResult: number;
  bothAnswered: boolean;
};

export async function settleDuelRating(db: LearningDB, match: RatingMatch, pending: boolean): Promise<RatingRecord | null> {
  const { code, revision, controlKey, hostId, guestId, hostResult, bothAnswered } = match;
  const readResult = () => db.prepare('SELECT host_before, guest_before, host_delta, control_key FROM physics_duel_rating WHERE code = ?')
    .bind(code).first<RatingRecord>();
  if (!pending) return readResult();
  if (!bothAnswered) {
    await db.prepare(`UPDATE physics_duel SET rating_pending = 0, revision = revision + 1
      WHERE code = ? AND revision = ? AND rating_pending = 1`).bind(code, revision).run();
    return null;
  }
  for (let attempt = 0; attempt < 4; attempt++) {
    const previous = await readResult();
    if (previous) return previous;
    const scores = await db.prepare(`SELECT
      COALESCE((SELECT rating FROM physics_control_rating WHERE user_id = ? AND control_key = ?), 1000) AS host_before,
      COALESCE((SELECT rating FROM physics_control_rating WHERE user_id = ? AND control_key = ?), 1000) AS guest_before
      FROM public_profile h CROSS JOIN public_profile g WHERE h.user_id = ? AND g.user_id = ?`)
      .bind(hostId, controlKey, guestId, controlKey, hostId, guestId).first<RatingPair>();
    if (!scores) return null;
    const { host_before, guest_before } = scores;
    const expected = 1 / (1 + 10 ** ((guest_before - host_before) / 400));
    const delta = Math.round(32 * ((hostResult + 1) / 2 - expected));
    const host_delta = Math.max(-host_before, Math.min(guest_before, delta));
    const inserted = await db.prepare(`INSERT OR IGNORE INTO physics_duel_rating
      (code, host_id, guest_id, host_before, guest_before, host_delta, control_key, host_result)
      SELECT d.code, h.user_id, g.user_id, ?, ?, ?, ?, ?
      FROM physics_duel d CROSS JOIN public_profile h CROSS JOIN public_profile g
      WHERE d.code = ? AND d.revision = ? AND d.rating_pending = 1
        AND h.user_id = ? AND g.user_id = ?
        AND COALESCE((SELECT rating FROM physics_control_rating WHERE user_id = h.user_id AND control_key = ?), 1000) = ?
        AND COALESCE((SELECT rating FROM physics_control_rating WHERE user_id = g.user_id AND control_key = ?), 1000) = ?`)
      .bind(host_before, guest_before, host_delta, controlKey, hostResult, code, revision, hostId, guestId,
        controlKey, host_before, controlKey, guest_before).run();
    if (inserted.meta.changes === 1) return { ...scores, host_delta, control_key: controlKey };
  }
  return readResult();
}

export function duelRatingFor(record: RatingRecord, isHost: boolean) {
  const change = isHost ? record.host_delta : -record.host_delta;
  return { rating: (isHost ? record.host_before : record.guest_before) + change, change };
}
