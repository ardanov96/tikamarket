CREATE TABLE `restock_alerts` (
	`id` varchar(36) NOT NULL,
	`product_id` varchar(36) NOT NULL,
	`product_slug` varchar(191) NOT NULL,
	`product_name` varchar(191) NOT NULL,
	`contact` varchar(191) NOT NULL,
	`restock_channel` enum('whatsapp','email') NOT NULL DEFAULT 'whatsapp',
	`notified_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `restock_alerts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `restock_alerts` ADD CONSTRAINT `restock_alerts_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `restock_product_pending_idx` ON `restock_alerts` (`product_id`,`notified_at`);