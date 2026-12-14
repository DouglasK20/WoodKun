ALTER TABLE `quotes` DROP FOREIGN KEY `quotes_customer_id_customers_id_fk`;
--> statement-breakpoint
-- O MySQL 8 não deixa mudar NULL/NOT NULL de uma coluna usada numa chave estrangeira (erro 1832):
-- a chave de project_id sai, a coluna vira NOT NULL e a chave volta igual
ALTER TABLE `quotes` DROP FOREIGN KEY `quotes_project_id_projects_id_fk`;--> statement-breakpoint
ALTER TABLE `quotes` MODIFY COLUMN `project_id` int NOT NULL;--> statement-breakpoint
ALTER TABLE `quotes` ADD CONSTRAINT `quotes_project_id_projects_id_fk` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `quotes` DROP COLUMN `customer_id`;
