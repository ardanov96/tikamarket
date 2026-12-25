CREATE TABLE `customer_addresses` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`label` varchar(64) NOT NULL,
	`recipient_name` varchar(191) NOT NULL,
	`recipient_phone` varchar(32) NOT NULL,
	`address` varchar(300) NOT NULL,
	`district` varchar(120),
	`city` varchar(120) NOT NULL,
	`province` varchar(120) NOT NULL,
	`postal_code` varchar(16) NOT NULL,
	`lat` double,
	`lng` double,
	`is_default` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `customer_addresses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `store_settings` (
	`id` varchar(32) NOT NULL,
	`cutoff_hour_wita` int NOT NULL DEFAULT 12,
	`max_daily_orders` int NOT NULL DEFAULT 30,
	`closed_dates` json NOT NULL,
	`announcement_text` varchar(240),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `store_settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `customer_addresses` ADD CONSTRAINT `customer_addresses_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `customer_addresses_user_idx` ON `customer_addresses` (`user_id`);