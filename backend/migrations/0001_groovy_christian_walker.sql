ALTER TABLE `cv_current` DROP FOREIGN KEY `cv_current_version_id_cv_versions_id_fk`;
--> statement-breakpoint
ALTER TABLE `admins` ADD CONSTRAINT `owner_singleton` CHECK (`admins`.`id` = 1);--> statement-breakpoint
ALTER TABLE `projects` ADD CONSTRAINT `published_featured_only` CHECK (NOT `projects`.`featured` OR `projects`.`status` = 'published');--> statement-breakpoint
ALTER TABLE `cv_current` ADD CONSTRAINT `current_cv_version_locale` FOREIGN KEY (`locale`,`version_id`) REFERENCES `cv_versions`(`locale`,`id`) ON DELETE no action ON UPDATE no action;