CREATE TABLE `shows` (
	`id` text PRIMARY KEY NOT NULL,
	`day` text,
	`year` integer,
	`rev` integer DEFAULT 0,
	`voice` integer DEFAULT 0,
	`name` text,
	`kind` text
);
