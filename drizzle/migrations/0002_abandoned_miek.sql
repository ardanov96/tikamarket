CREATE TABLE `product_reviews` (
	`id` varchar(36) NOT NULL,
	`product_id` varchar(36) NOT NULL,
	`order_id` varchar(36) NOT NULL,
	`order_number` varchar(64) NOT NULL,
	`reviewer_name` varchar(191) NOT NULL,
	`reviewer_city` varchar(120) NOT NULL,
	`courier_label` varchar(80),
	`rating` int NOT NULL,
	`comment` text NOT NULL,
	`is_published` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `product_reviews_id` PRIMARY KEY(`id`),
	CONSTRAINT `reviews_order_product_uniq` UNIQUE(`order_id`,`product_id`)
);
--> statement-breakpoint
ALTER TABLE `orders` ADD `scheduled_delivery_date` varchar(16);--> statement-breakpoint
ALTER TABLE `product_reviews` ADD CONSTRAINT `product_reviews_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `product_reviews` ADD CONSTRAINT `product_reviews_order_id_orders_id_fk` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `reviews_product_idx` ON `product_reviews` (`product_id`,`is_published`);