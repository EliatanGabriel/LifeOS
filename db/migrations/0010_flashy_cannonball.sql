CREATE TABLE `wheel_area_settings` (
	`area_id` text PRIMARY KEY NOT NULL,
	`mode` text DEFAULT 'manual' NOT NULL,
	`dimension` text,
	`manual_score100` integer,
	`weights` text,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `wheel_score_history` (
	`id` text PRIMARY KEY NOT NULL,
	`area_id` text NOT NULL,
	`area_name` text NOT NULL,
	`score` integer NOT NULL,
	`previous_score` integer,
	`delta` integer,
	`kind` text DEFAULT 'snapshot' NOT NULL,
	`mode` text DEFAULT 'manual' NOT NULL,
	`reason` text,
	`source` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL
);
