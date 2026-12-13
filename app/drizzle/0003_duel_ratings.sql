ALTER TABLE public_profile ADD COLUMN rating INTEGER NOT NULL DEFAULT 1000;
--> statement-breakpoint
ALTER TABLE public_profile ADD COLUMN rated_duels INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE physics_duel ADD COLUMN rating_pending INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE INDEX physics_duel_rating_due ON physics_duel (open_until) WHERE rating_pending = 1;
--> statement-breakpoint
CREATE INDEX public_profile_leaderboard ON public_profile (rating DESC, rated_duels DESC, username) WHERE rated_duels > 0;
--> statement-breakpoint
CREATE TABLE physics_duel_rating (
  code TEXT PRIMARY KEY NOT NULL,
  host_id TEXT NOT NULL,
  guest_id TEXT NOT NULL,
  host_before INTEGER NOT NULL,
  guest_before INTEGER NOT NULL,
  host_delta INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TRIGGER apply_duel_rating AFTER INSERT ON physics_duel_rating
BEGIN
  UPDATE public_profile SET rating = rating + NEW.host_delta, rated_duels = rated_duels + 1
  WHERE user_id = NEW.host_id;
  UPDATE public_profile SET rating = rating - NEW.host_delta, rated_duels = rated_duels + 1
  WHERE user_id = NEW.guest_id;
  UPDATE physics_duel SET rating_pending = 0, revision = revision + 1 WHERE code = NEW.code;
END;
