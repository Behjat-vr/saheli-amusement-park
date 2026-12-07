CREATE TABLE `records` (
 `id` text PRIMARY KEY NOT NULL,
 `name` text NOT NULL,
 `score` integer NOT NULL CHECK (`score` >= 0),
 `created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `records_score_idx` ON `records` (`score`);
