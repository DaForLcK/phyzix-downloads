CREATE TABLE physics_control_rating (
  user_id TEXT NOT NULL,
  control_key TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 1000,
  rated_duels INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, control_key)
);
--> statement-breakpoint
CREATE INDEX physics_control_rating_leaderboard
  ON physics_control_rating (control_key, rating DESC, rated_duels DESC, user_id)
  WHERE rated_duels > 0;
--> statement-breakpoint
ALTER TABLE physics_duel_rating ADD COLUMN control_key TEXT NOT NULL DEFAULT 'legacy';
--> statement-breakpoint
ALTER TABLE physics_duel_rating ADD COLUMN host_result INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
DROP TRIGGER apply_duel_rating;
--> statement-breakpoint
CREATE TRIGGER apply_duel_rating AFTER INSERT ON physics_duel_rating
BEGIN
  UPDATE public_profile SET rating = rating + NEW.host_delta, rated_duels = rated_duels + 1
  WHERE user_id = NEW.host_id;
  UPDATE public_profile SET rating = rating - NEW.host_delta, rated_duels = rated_duels + 1
  WHERE user_id = NEW.guest_id;
  INSERT OR IGNORE INTO physics_control_rating (user_id, control_key, rating, rated_duels)
    VALUES (NEW.host_id, NEW.control_key, 1000, 0);
  INSERT OR IGNORE INTO physics_control_rating (user_id, control_key, rating, rated_duels)
    VALUES (NEW.guest_id, NEW.control_key, 1000, 0);
  UPDATE physics_control_rating SET rating = rating + NEW.host_delta, rated_duels = rated_duels + 1
    WHERE user_id = NEW.host_id AND control_key = NEW.control_key;
  UPDATE physics_control_rating SET rating = rating - NEW.host_delta, rated_duels = rated_duels + 1
    WHERE user_id = NEW.guest_id AND control_key = NEW.control_key;
  UPDATE physics_duel SET rating_pending = 0, revision = revision + 1 WHERE code = NEW.code;
END;
