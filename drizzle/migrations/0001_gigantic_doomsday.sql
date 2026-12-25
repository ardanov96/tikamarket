CREATE TABLE `vouchers` (
	`id` varchar(36) NOT NULL,
	`code` varchar(48) NOT NULL,
	`description` varchar(191) NOT NULL,
	`discount_type` enum('percent','fixed_amount','free_shipping') NOT NULL DEFAULT 'fixed_amount',
	`discount_value` int NOT NULL,
	`max_discount_idr` int,
	`min_subtotal_idr` int NOT NULL DEFAULT 0,
	`usage_limit` int,
	`used_count` int NOT NULL DEFAULT 0,
	`starts_at` timestamp,
	`expires_at` timestamp,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `vouchers_id` PRIMARY KEY(`id`),
	CONSTRAINT `vouchers_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `freshness_claims` (
	`id` varchar(36) NOT NULL,
	`order_id` varchar(36) NOT NULL,
	`order_number` varchar(64) NOT NULL,
	`customer_name` varchar(191) NOT NULL,
	`customer_phone` varchar(32) NOT NULL,
	`customer_email` varchar(191),
	`claim_issue_type` enum('damaged','melted_not_cold','rotten','missing_item','other') NOT NULL DEFAULT 'damaged',
	`description` text NOT NULL,
	`evidence_url` text,
	`claim_resolution` enum('refund','reship','voucher') NOT NULL DEFAULT 'refund',
	`claim_status` enum('pending','approved_refund','approved_reship','rejected') NOT NULL DEFAULT 'pending',
	`refund_amount_idr` int NOT NULL DEFAULT 0,
	`admin_notes` text,
	`reviewed_by` varchar(191),
	`reviewed_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `freshness_claims_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `orders` ADD `voucher_code` varchar(48);--> statement-breakpoint
ALTER TABLE `orders` ADD `discount_idr` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `freshness_claims` ADD CONSTRAINT `freshness_claims_order_id_orders_id_fk` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `vouchers_active_idx` ON `vouchers` (`is_active`,`code`);--> statement-breakpoint
CREATE INDEX `claims_order_idx` ON `freshness_claims` (`order_id`);--> statement-breakpoint
CREATE INDEX `claims_status_idx` ON `freshness_claims` (`claim_status`,`created_at`);