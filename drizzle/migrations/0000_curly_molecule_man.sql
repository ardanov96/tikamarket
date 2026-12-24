CREATE TABLE `accounts` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`account_id` varchar(191) NOT NULL,
	`provider_id` varchar(64) NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`access_token_expires_at` timestamp,
	`refresh_token_expires_at` timestamp,
	`scope` text,
	`id_token` text,
	`password` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `accounts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`token` varchar(191) NOT NULL,
	`expires_at` timestamp NOT NULL,
	`ip_address` varchar(64),
	`user_agent` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `sessions_token_unique` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` varchar(36) NOT NULL,
	`name` varchar(191) NOT NULL,
	`email` varchar(191) NOT NULL,
	`email_verified` boolean NOT NULL DEFAULT false,
	`image` text,
	`phone` varchar(32),
	`role` varchar(32) NOT NULL DEFAULT 'customer',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `verifications` (
	`id` varchar(36) NOT NULL,
	`identifier` varchar(191) NOT NULL,
	`value` text NOT NULL,
	`expires_at` timestamp NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `verifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cms_articles` (
	`id` varchar(36) NOT NULL,
	`slug` varchar(191) NOT NULL,
	`title` varchar(191) NOT NULL,
	`excerpt` text,
	`content` text NOT NULL,
	`cover_image_url` text,
	`author_name` varchar(120) NOT NULL DEFAULT 'Tim Tika Fresh',
	`is_published` boolean NOT NULL DEFAULT false,
	`published_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cms_articles_id` PRIMARY KEY(`id`),
	CONSTRAINT `cms_articles_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `cms_banners` (
	`id` varchar(36) NOT NULL,
	`title` varchar(191) NOT NULL,
	`subtitle` text,
	`image_url` text NOT NULL,
	`cta_label` varchar(64),
	`cta_href` varchar(191),
	`position` varchar(32) NOT NULL DEFAULT 'hero',
	`is_active` boolean NOT NULL DEFAULT true,
	`sort_order` int NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cms_banners_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cms_pages` (
	`id` varchar(36) NOT NULL,
	`slug` varchar(191) NOT NULL,
	`title` varchar(191) NOT NULL,
	`content` text NOT NULL,
	`meta_description` varchar(300),
	`is_published` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cms_pages_id` PRIMARY KEY(`id`),
	CONSTRAINT `cms_pages_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `inventory_batches` (
	`id` varchar(36) NOT NULL,
	`product_id` varchar(36) NOT NULL,
	`variant_id` varchar(36),
	`batch_code` varchar(64) NOT NULL,
	`harvest_date` timestamp NOT NULL,
	`expiry_date` timestamp NOT NULL,
	`qty_initial` int NOT NULL,
	`qty_remaining` int NOT NULL,
	`notes` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `inventory_batches_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `product_images` (
	`id` varchar(36) NOT NULL,
	`product_id` varchar(36) NOT NULL,
	`url` text NOT NULL,
	`alt` varchar(191),
	`position` int NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `product_images_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `product_variants` (
	`id` varchar(36) NOT NULL,
	`product_id` varchar(36) NOT NULL,
	`sku` varchar(64) NOT NULL,
	`name` varchar(120) NOT NULL,
	`price_idr` int NOT NULL,
	`weight_grams` int NOT NULL DEFAULT 500,
	`stock` int NOT NULL DEFAULT 0,
	`options` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `product_variants_id` PRIMARY KEY(`id`),
	CONSTRAINT `product_variants_sku_unique` UNIQUE(`sku`)
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` varchar(36) NOT NULL,
	`sku` varchar(64) NOT NULL,
	`slug` varchar(191) NOT NULL,
	`name` varchar(191) NOT NULL,
	`description` text,
	`category` varchar(64) NOT NULL,
	`origin` varchar(120) NOT NULL DEFAULT 'Pupuan, Tabanan, Bali',
	`storage_type` enum('ambient','chiller','frozen') NOT NULL DEFAULT 'chiller',
	`shelf_life_days` int NOT NULL DEFAULT 5,
	`requires_cold_packaging` boolean NOT NULL DEFAULT true,
	`packaging_weight_grams` int NOT NULL DEFAULT 150,
	`allowed_courier_segments` json NOT NULL,
	`base_price_idr` int NOT NULL,
	`cost_price_idr` int,
	`weight_grams` int NOT NULL DEFAULT 500,
	`stock` int NOT NULL DEFAULT 0,
	`low_stock_threshold` int NOT NULL DEFAULT 5,
	`product_status` enum('draft','active','archived') NOT NULL DEFAULT 'draft',
	`metadata` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `products_id` PRIMARY KEY(`id`),
	CONSTRAINT `products_sku_unique` UNIQUE(`sku`),
	CONSTRAINT `products_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `order_items` (
	`id` varchar(36) NOT NULL,
	`order_id` varchar(36) NOT NULL,
	`product_id` varchar(36),
	`variant_id` varchar(36),
	`batch_id` varchar(36),
	`sku` varchar(64) NOT NULL,
	`product_name` varchar(191) NOT NULL,
	`variant_name` varchar(120),
	`quantity` int NOT NULL,
	`unit_price_idr` int NOT NULL,
	`weight_grams` int NOT NULL,
	CONSTRAINT `order_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `order_status_history` (
	`id` varchar(36) NOT NULL,
	`order_id` varchar(36) NOT NULL,
	`from_status` varchar(32),
	`to_status` varchar(32) NOT NULL,
	`changed_by` varchar(191),
	`reason` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `order_status_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` varchar(36) NOT NULL,
	`order_number` varchar(64) NOT NULL,
	`user_id` varchar(36),
	`channel_id` varchar(36),
	`channel_type` varchar(32) NOT NULL DEFAULT 'webstore',
	`external_order_id` varchar(120),
	`customer_name` varchar(191) NOT NULL,
	`customer_phone` varchar(32) NOT NULL,
	`customer_email` varchar(191),
	`shipping_address` json NOT NULL,
	`shipping_segment` enum('local_instant','domestic_perishable') NOT NULL DEFAULT 'domestic_perishable',
	`courier_code` varchar(64),
	`courier_service` varchar(120),
	`tracking_number` varchar(120),
	`subtotal_idr` int NOT NULL,
	`shipping_cost_idr` int NOT NULL DEFAULT 0,
	`packaging_fee_idr` int NOT NULL DEFAULT 0,
	`total_idr` int NOT NULL,
	`order_status` enum('new','confirmed','packed','shipped','delivered','cancelled','returned') NOT NULL DEFAULT 'new',
	`payment_status` enum('pending','paid','refunded','failed') NOT NULL DEFAULT 'pending',
	`reserved_until` timestamp,
	`notes` text,
	`metadata` json,
	`ordered_at` timestamp NOT NULL DEFAULT (now()),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `orders_order_number_unique` UNIQUE(`order_number`),
	CONSTRAINT `orders_channel_external_idx` UNIQUE(`channel_type`,`external_order_id`)
);
--> statement-breakpoint
CREATE TABLE `payment_transactions` (
	`id` varchar(36) NOT NULL,
	`order_id` varchar(36) NOT NULL,
	`provider` varchar(32) NOT NULL,
	`external_ref` varchar(191) NOT NULL,
	`method` varchar(64),
	`amount_idr` int NOT NULL,
	`payment_status` enum('pending','paid','refunded','failed') NOT NULL DEFAULT 'pending',
	`raw_payload` json,
	`paid_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `payment_transactions_id` PRIMARY KEY(`id`),
	CONSTRAINT `payment_transactions_external_ref_unique` UNIQUE(`external_ref`)
);
--> statement-breakpoint
CREATE TABLE `channel_product_variants` (
	`id` varchar(36) NOT NULL,
	`channel_product_id` varchar(36) NOT NULL,
	`product_variant_id` varchar(36) NOT NULL,
	`external_variant_id` varchar(120) NOT NULL,
	`external_sku` varchar(64),
	`external_stock` int,
	`sync_status` enum('pending','synced','failed','out_of_sync') NOT NULL DEFAULT 'pending',
	`last_synced_at` timestamp,
	`sync_error` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `channel_product_variants_id` PRIMARY KEY(`id`),
	CONSTRAINT `cpv_mapping_idx` UNIQUE(`channel_product_id`,`product_variant_id`)
);
--> statement-breakpoint
CREATE TABLE `channel_products` (
	`id` varchar(36) NOT NULL,
	`channel_id` varchar(36) NOT NULL,
	`product_id` varchar(36) NOT NULL,
	`external_id` varchar(120) NOT NULL,
	`external_url` text,
	`external_sku` varchar(64),
	`external_stock` int,
	`sync_status` enum('pending','synced','failed','out_of_sync') NOT NULL DEFAULT 'pending',
	`last_synced_at` timestamp,
	`sync_error` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `channel_products_id` PRIMARY KEY(`id`),
	CONSTRAINT `channel_products_mapping_idx` UNIQUE(`channel_id`,`product_id`)
);
--> statement-breakpoint
CREATE TABLE `channels` (
	`id` varchar(36) NOT NULL,
	`channel_type` enum('paxel_market','tokopedia','shopee','tiktok','instagram','facebook','whatsapp') NOT NULL,
	`name` varchar(120) NOT NULL,
	`credentials` json NOT NULL,
	`config` json,
	`channel_status` enum('connected','disconnected','error','syncing') NOT NULL DEFAULT 'disconnected',
	`last_sync_at` timestamp,
	`last_error` text,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `channels_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sync_jobs` (
	`id` varchar(36) NOT NULL,
	`type` varchar(32) NOT NULL,
	`status` varchar(24) NOT NULL DEFAULT 'pending',
	`product_id` varchar(36),
	`channel_id` varchar(36),
	`payload` json,
	`error` text,
	`started_at` timestamp,
	`completed_at` timestamp,
	`retry_count` int NOT NULL DEFAULT 0,
	`last_retry_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sync_jobs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `webhook_logs` (
	`id` varchar(36) NOT NULL,
	`channel_type` varchar(32) NOT NULL,
	`event_type` varchar(64),
	`status` varchar(32) NOT NULL,
	`status_code` varchar(16),
	`payload` json,
	`error` text,
	`duration_ms` varchar(24),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `webhook_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `accounts` ADD CONSTRAINT `accounts_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inventory_batches` ADD CONSTRAINT `inventory_batches_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inventory_batches` ADD CONSTRAINT `inventory_batches_variant_id_product_variants_id_fk` FOREIGN KEY (`variant_id`) REFERENCES `product_variants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `product_images` ADD CONSTRAINT `product_images_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `product_variants` ADD CONSTRAINT `product_variants_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_order_id_orders_id_fk` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_variant_id_product_variants_id_fk` FOREIGN KEY (`variant_id`) REFERENCES `product_variants`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_batch_id_inventory_batches_id_fk` FOREIGN KEY (`batch_id`) REFERENCES `inventory_batches`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `order_status_history` ADD CONSTRAINT `order_status_history_order_id_orders_id_fk` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `orders` ADD CONSTRAINT `orders_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `orders` ADD CONSTRAINT `orders_channel_id_channels_id_fk` FOREIGN KEY (`channel_id`) REFERENCES `channels`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payment_transactions` ADD CONSTRAINT `payment_transactions_order_id_orders_id_fk` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `channel_product_variants` ADD CONSTRAINT `cpv_channel_product_fk` FOREIGN KEY (`channel_product_id`) REFERENCES `channel_products`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `channel_product_variants` ADD CONSTRAINT `cpv_product_variant_fk` FOREIGN KEY (`product_variant_id`) REFERENCES `product_variants`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `channel_products` ADD CONSTRAINT `channel_products_channel_id_channels_id_fk` FOREIGN KEY (`channel_id`) REFERENCES `channels`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `channel_products` ADD CONSTRAINT `channel_products_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sync_jobs` ADD CONSTRAINT `sync_jobs_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sync_jobs` ADD CONSTRAINT `sync_jobs_channel_id_channels_id_fk` FOREIGN KEY (`channel_id`) REFERENCES `channels`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `accounts_user_id_idx` ON `accounts` (`user_id`);--> statement-breakpoint
CREATE INDEX `sessions_user_id_idx` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX `cms_articles_published_idx` ON `cms_articles` (`is_published`,`published_at`);--> statement-breakpoint
CREATE INDEX `cms_banners_position_idx` ON `cms_banners` (`position`,`is_active`);--> statement-breakpoint
CREATE INDEX `inventory_batches_fefo_idx` ON `inventory_batches` (`product_id`,`expiry_date`);--> statement-breakpoint
CREATE INDEX `inventory_batches_variant_idx` ON `inventory_batches` (`variant_id`,`expiry_date`);--> statement-breakpoint
CREATE INDEX `product_images_product_idx` ON `product_images` (`product_id`);--> statement-breakpoint
CREATE INDEX `product_variants_product_idx` ON `product_variants` (`product_id`);--> statement-breakpoint
CREATE INDEX `products_category_idx` ON `products` (`category`);--> statement-breakpoint
CREATE INDEX `products_status_idx` ON `products` (`product_status`);--> statement-breakpoint
CREATE INDEX `order_items_order_idx` ON `order_items` (`order_id`);--> statement-breakpoint
CREATE INDEX `order_status_history_order_idx` ON `order_status_history` (`order_id`);--> statement-breakpoint
CREATE INDEX `orders_channel_idx` ON `orders` (`channel_id`);--> statement-breakpoint
CREATE INDEX `orders_status_idx` ON `orders` (`order_status`);--> statement-breakpoint
CREATE INDEX `orders_ordered_at_idx` ON `orders` (`ordered_at`);--> statement-breakpoint
CREATE INDEX `payment_transactions_order_idx` ON `payment_transactions` (`order_id`);--> statement-breakpoint
CREATE INDEX `channel_products_external_idx` ON `channel_products` (`channel_id`,`external_id`);--> statement-breakpoint
CREATE INDEX `channels_type_idx` ON `channels` (`channel_type`);--> statement-breakpoint
CREATE INDEX `channels_status_idx` ON `channels` (`channel_status`);--> statement-breakpoint
CREATE INDEX `sync_jobs_status_idx` ON `sync_jobs` (`status`);--> statement-breakpoint
CREATE INDEX `sync_jobs_product_idx` ON `sync_jobs` (`product_id`);--> statement-breakpoint
CREATE INDEX `webhook_logs_channel_idx` ON `webhook_logs` (`channel_type`,`created_at`);--> statement-breakpoint
CREATE INDEX `webhook_logs_status_idx` ON `webhook_logs` (`status`);