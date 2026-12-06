CREATE TABLE `time_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`task_id` text,
	`project_id` text,
	`category_id` text,
	`title` text NOT NULL,
	`notes` text,
	`duration_sec` integer DEFAULT 0 NOT NULL,
	`started_at` text,
	`ended_at` text,
	`date` text NOT NULL,
	`kind` text DEFAULT 'focus' NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE set null
);
