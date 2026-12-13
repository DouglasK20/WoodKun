ALTER TABLE `quotes` DROP FOREIGN KEY `quotes_customer_id_customers_id_fk`;
--> statement-breakpoint
ALTER TABLE `quotes` MODIFY COLUMN `project_id` int NOT NULL;--> statement-breakpoint
ALTER TABLE `quotes` DROP COLUMN `customer_id`;