CREATE TABLE `projects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`customer_id` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`zip_code` varchar(9),
	`street` varchar(255),
	`number` varchar(20),
	`complement` varchar(100),
	`neighborhood` varchar(100),
	`city` varchar(100),
	`state` varchar(2),
	`notes` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `projects_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `quotes` ADD `project_id` int;--> statement-breakpoint
ALTER TABLE `projects` ADD CONSTRAINT `projects_customer_id_customers_id_fk` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `projects_customer_id_idx` ON `projects` (`customer_id`);--> statement-breakpoint
ALTER TABLE `quotes` ADD CONSTRAINT `quotes_project_id_projects_id_fk` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Migração de dados: cada orçamento que já existia ganha um projeto próprio (mesmo título e cliente).
-- A tabela projects acabou de ser criada (vazia), então o projeto usa o mesmo id do orçamento
INSERT INTO `projects` (`id`, `customer_id`, `name`, `created_at`, `updated_at`) SELECT `id`, `customer_id`, `title`, `created_at`, `created_at` FROM `quotes`;--> statement-breakpoint
UPDATE `quotes` SET `project_id` = `id`;
