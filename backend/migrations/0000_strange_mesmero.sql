CREATE TABLE `admin_sessions` (
	`token_hash` char(64) NOT NULL,
	`admin_id` int NOT NULL,
	`expires_at` datetime(3) NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `admin_sessions_token_hash` PRIMARY KEY(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `admins` (
	`id` int NOT NULL,
	`email` varchar(254) NOT NULL,
	`name` varchar(120) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `admins_id` PRIMARY KEY(`id`),
	CONSTRAINT `admins_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `analytics_events` (
	`id` char(36) NOT NULL,
	`event_type` enum('page_view','project_view','cv_download','cta_click') NOT NULL,
	`entity_id` char(36),
	`session_id` char(36),
	`route` varchar(180) NOT NULL,
	`locale` enum('en','vi') NOT NULL,
	`dedupe_key` char(64),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `analytics_events_id` PRIMARY KEY(`id`),
	CONSTRAINT `analytics_events_dedupe_key_unique` UNIQUE(`dedupe_key`)
);
--> statement-breakpoint
CREATE TABLE `auth_throttle` (
	`scope_hash` char(64) NOT NULL,
	`hits` bigint NOT NULL,
	`expires_at` datetime(3) NOT NULL,
	CONSTRAINT `auth_throttle_scope_hash` PRIMARY KEY(`scope_hash`)
);
--> statement-breakpoint
CREATE TABLE `career_items` (
	`id` char(36) NOT NULL,
	`kind` enum('experiences','education','certifications') NOT NULL,
	`visible` boolean NOT NULL DEFAULT true,
	`sort_order` int NOT NULL DEFAULT 0,
	`start_date` char(10),
	`end_date` char(10),
	`media_id` char(36),
	`payload` json NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `career_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `customers` (
	`id` char(36) NOT NULL,
	`name` varchar(120) NOT NULL,
	`email` varchar(254) NOT NULL,
	`phone` varchar(40),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `customers_id` PRIMARY KEY(`id`),
	CONSTRAINT `customers_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `cv_current` (
	`locale` enum('en','vi') NOT NULL,
	`version_id` char(36),
	CONSTRAINT `cv_current_locale` PRIMARY KEY(`locale`)
);
--> statement-breakpoint
CREATE TABLE `cv_versions` (
	`id` char(36) NOT NULL,
	`locale` enum('en','vi') NOT NULL,
	`media_id` char(36) NOT NULL,
	`version` varchar(60) NOT NULL,
	`status` enum('draft','published','archived') NOT NULL DEFAULT 'draft',
	`published_at` datetime(3),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `cv_versions_id` PRIMARY KEY(`id`),
	CONSTRAINT `cv_locale_version` UNIQUE(`locale`,`version`),
	CONSTRAINT `cv_locale_id` UNIQUE(`locale`,`id`)
);
--> statement-breakpoint
CREATE TABLE `inquiries` (
	`id` char(36) NOT NULL,
	`customer_id` char(36) NOT NULL,
	`service_id` char(36),
	`session_id` char(36),
	`type` enum('general','project_brief') NOT NULL,
	`status` enum('new','consulting','quoted','in_progress','completed','cancelled') NOT NULL DEFAULT 'new',
	`contact_name` varchar(120) NOT NULL,
	`contact_email` varchar(254) NOT NULL,
	`contact_phone` varchar(40),
	`brief` text NOT NULL,
	`estimated_budget` varchar(120),
	`desired_timeline` varchar(120),
	`expected_deadline` char(10),
	`idempotency_key` char(64) NOT NULL,
	`payload_hash` char(64) NOT NULL,
	`deleted_at` datetime(3),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `inquiries_id` PRIMARY KEY(`id`),
	CONSTRAINT `inquiries_idempotency_key_unique` UNIQUE(`idempotency_key`)
);
--> statement-breakpoint
CREATE TABLE `inquiry_attachments` (
	`inquiry_id` char(36) NOT NULL,
	`media_id` char(36) NOT NULL,
	CONSTRAINT `inquiry_attachments_inquiry_id_media_id_pk` PRIMARY KEY(`inquiry_id`,`media_id`),
	CONSTRAINT `inquiry_attachments_media_id_unique` UNIQUE(`media_id`)
);
--> statement-breakpoint
CREATE TABLE `inquiry_status_history` (
	`id` char(36) NOT NULL,
	`inquiry_id` char(36) NOT NULL,
	`from_status` enum('new','consulting','quoted','in_progress','completed','cancelled'),
	`to_status` enum('new','consulting','quoted','in_progress','completed','cancelled') NOT NULL,
	`note` text NOT NULL,
	`changed_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `inquiry_status_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `inquiry_notes` (
	`id` char(36) NOT NULL,
	`inquiry_id` char(36) NOT NULL,
	`content` text NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `inquiry_notes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `media` (
	`id` char(36) NOT NULL,
	`storage_key` varchar(64) NOT NULL,
	`file_name` varchar(200) NOT NULL,
	`mime_type` varchar(40) NOT NULL,
	`size_bytes` int NOT NULL,
	`visibility` enum('private','public') NOT NULL,
	`folder` enum('projects','profile','cv','inquiries','general','certifications') NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `media_id` PRIMARY KEY(`id`),
	CONSTRAINT `media_storage_key_unique` UNIQUE(`storage_key`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` char(36) NOT NULL,
	`inquiry_id` char(36) NOT NULL,
	`channel` enum('admin','telegram') NOT NULL,
	`title` varchar(120) NOT NULL,
	`message` text NOT NULL,
	`status` enum('unread','read','pending','sending','sent','failed') NOT NULL,
	`attempts` int NOT NULL DEFAULT 0,
	`next_attempt_at` datetime(3),
	`lease_token` char(36),
	`error_code` varchar(60),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`),
	CONSTRAINT `notification_inquiry_channel` UNIQUE(`inquiry_id`,`channel`)
);
--> statement-breakpoint
CREATE TABLE `project_media` (
	`id` char(36) NOT NULL,
	`project_id` char(36) NOT NULL,
	`asset_id` char(36),
	`media_type` enum('image','video') NOT NULL,
	`external_url` varchar(2048),
	`sort_order` int NOT NULL DEFAULT 0,
	`payload` json NOT NULL,
	CONSTRAINT `project_media_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `project_skills` (
	`project_id` char(36) NOT NULL,
	`skill_id` char(36) NOT NULL,
	CONSTRAINT `project_skills_project_id_skill_id_pk` PRIMARY KEY(`project_id`,`skill_id`)
);
--> statement-breakpoint
CREATE TABLE `project_slug_redirects` (
	`slug` varchar(140) NOT NULL,
	`project_id` char(36) NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `project_slug_redirects_slug` PRIMARY KEY(`slug`)
);
--> statement-breakpoint
CREATE TABLE `project_translations` (
	`project_id` char(36) NOT NULL,
	`locale` enum('en','vi') NOT NULL,
	`title` varchar(150) NOT NULL,
	`summary` text NOT NULL,
	CONSTRAINT `project_translations_project_id_locale_pk` PRIMARY KEY(`project_id`,`locale`)
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`id` char(36) NOT NULL,
	`slug` varchar(140) NOT NULL,
	`category` varchar(40) NOT NULL,
	`status` enum('draft','published','archived') NOT NULL DEFAULT 'draft',
	`project_state` enum('planned','active','completed','paused') NOT NULL DEFAULT 'completed',
	`featured` boolean NOT NULL DEFAULT false,
	`sort_order` int NOT NULL DEFAULT 0,
	`thumbnail_id` char(36),
	`payload` json NOT NULL,
	`deleted_at` datetime(3),
	`published_at` datetime(3),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `projects_id` PRIMARY KEY(`id`),
	CONSTRAINT `projects_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `seo_metadata` (
	`id` char(36) NOT NULL,
	`route` varchar(180) NOT NULL,
	`locale` enum('en','vi') NOT NULL,
	`image_id` char(36),
	`payload` json NOT NULL,
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `seo_metadata_id` PRIMARY KEY(`id`),
	CONSTRAINT `seo_route_locale` UNIQUE(`route`,`locale`)
);
--> statement-breakpoint
CREATE TABLE `services` (
	`id` char(36) NOT NULL,
	`slug` varchar(140) NOT NULL,
	`status` enum('draft','published','archived') NOT NULL DEFAULT 'draft',
	`sort_order` int NOT NULL DEFAULT 0,
	`payload` json NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `services_id` PRIMARY KEY(`id`),
	CONSTRAINT `services_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `site_settings` (
	`setting_key` varchar(20) NOT NULL,
	`payload` json NOT NULL,
	`media_id` char(36),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `site_settings_setting_key` PRIMARY KEY(`setting_key`)
);
--> statement-breakpoint
CREATE TABLE `skill_groups` (
	`id` char(36) NOT NULL,
	`visible` boolean NOT NULL DEFAULT true,
	`sort_order` int NOT NULL DEFAULT 0,
	`payload` json NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `skill_groups_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `skills` (
	`id` char(36) NOT NULL,
	`group_id` char(36) NOT NULL,
	`name` varchar(80) NOT NULL,
	`visible` boolean NOT NULL DEFAULT true,
	`sort_order` int NOT NULL DEFAULT 0,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `skills_id` PRIMARY KEY(`id`),
	CONSTRAINT `skills_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `traffic_sessions` (
	`id` char(36) NOT NULL,
	`source` varchar(100) NOT NULL,
	`device` enum('desktop','mobile','tablet','unknown') NOT NULL,
	`country` char(2),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`last_seen_at` datetime(3) NOT NULL,
	CONSTRAINT `traffic_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `admin_sessions` ADD CONSTRAINT `admin_sessions_admin_id_admins_id_fk` FOREIGN KEY (`admin_id`) REFERENCES `admins`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `analytics_events` ADD CONSTRAINT `analytics_events_session_id_traffic_sessions_id_fk` FOREIGN KEY (`session_id`) REFERENCES `traffic_sessions`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `career_items` ADD CONSTRAINT `career_items_media_id_media_id_fk` FOREIGN KEY (`media_id`) REFERENCES `media`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cv_current` ADD CONSTRAINT `cv_current_version_id_cv_versions_id_fk` FOREIGN KEY (`version_id`) REFERENCES `cv_versions`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cv_versions` ADD CONSTRAINT `cv_versions_media_id_media_id_fk` FOREIGN KEY (`media_id`) REFERENCES `media`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inquiries` ADD CONSTRAINT `inquiries_customer_id_customers_id_fk` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inquiries` ADD CONSTRAINT `inquiries_service_id_services_id_fk` FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inquiries` ADD CONSTRAINT `inquiries_session_id_traffic_sessions_id_fk` FOREIGN KEY (`session_id`) REFERENCES `traffic_sessions`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inquiry_attachments` ADD CONSTRAINT `inquiry_attachments_inquiry_id_inquiries_id_fk` FOREIGN KEY (`inquiry_id`) REFERENCES `inquiries`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inquiry_attachments` ADD CONSTRAINT `inquiry_attachments_media_id_media_id_fk` FOREIGN KEY (`media_id`) REFERENCES `media`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inquiry_status_history` ADD CONSTRAINT `inquiry_status_history_inquiry_id_inquiries_id_fk` FOREIGN KEY (`inquiry_id`) REFERENCES `inquiries`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inquiry_notes` ADD CONSTRAINT `inquiry_notes_inquiry_id_inquiries_id_fk` FOREIGN KEY (`inquiry_id`) REFERENCES `inquiries`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_inquiry_id_inquiries_id_fk` FOREIGN KEY (`inquiry_id`) REFERENCES `inquiries`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `project_media` ADD CONSTRAINT `project_media_project_id_projects_id_fk` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `project_media` ADD CONSTRAINT `project_media_asset_id_media_id_fk` FOREIGN KEY (`asset_id`) REFERENCES `media`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `project_skills` ADD CONSTRAINT `project_skills_project_id_projects_id_fk` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `project_skills` ADD CONSTRAINT `project_skills_skill_id_skills_id_fk` FOREIGN KEY (`skill_id`) REFERENCES `skills`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `project_slug_redirects` ADD CONSTRAINT `project_slug_redirects_project_id_projects_id_fk` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `project_translations` ADD CONSTRAINT `project_translations_project_id_projects_id_fk` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `projects` ADD CONSTRAINT `projects_thumbnail_id_media_id_fk` FOREIGN KEY (`thumbnail_id`) REFERENCES `media`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `seo_metadata` ADD CONSTRAINT `seo_metadata_image_id_media_id_fk` FOREIGN KEY (`image_id`) REFERENCES `media`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `site_settings` ADD CONSTRAINT `site_settings_media_id_media_id_fk` FOREIGN KEY (`media_id`) REFERENCES `media`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `skills` ADD CONSTRAINT `skills_group_id_skill_groups_id_fk` FOREIGN KEY (`group_id`) REFERENCES `skill_groups`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `session_expiry` ON `admin_sessions` (`expires_at`);--> statement-breakpoint
CREATE INDEX `analytics_event_date` ON `analytics_events` (`event_type`,`created_at`);--> statement-breakpoint
CREATE INDEX `analytics_entity` ON `analytics_events` (`event_type`,`entity_id`);--> statement-breakpoint
CREATE INDEX `analytics_date` ON `analytics_events` (`created_at`);--> statement-breakpoint
CREATE INDEX `auth_throttle_expiry` ON `auth_throttle` (`expires_at`);--> statement-breakpoint
CREATE INDEX `career_display` ON `career_items` (`kind`,`visible`,`sort_order`);--> statement-breakpoint
CREATE INDEX `inquiry_status_date` ON `inquiries` (`deleted_at`,`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `inquiry_date` ON `inquiries` (`created_at`);--> statement-breakpoint
CREATE INDEX `inquiry_customer_date` ON `inquiries` (`customer_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `history_inquiry_date` ON `inquiry_status_history` (`inquiry_id`,`changed_at`);--> statement-breakpoint
CREATE INDEX `notes_inquiry_date` ON `inquiry_notes` (`inquiry_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `media_folder_date` ON `media` (`folder`,`created_at`);--> statement-breakpoint
CREATE INDEX `notification_outbox` ON `notifications` (`channel`,`status`,`next_attempt_at`);--> statement-breakpoint
CREATE INDEX `notification_date` ON `notifications` (`created_at`);--> statement-breakpoint
CREATE INDEX `project_gallery_order` ON `project_media` (`project_id`,`sort_order`);--> statement-breakpoint
CREATE INDEX `project_skills_reverse` ON `project_skills` (`skill_id`,`project_id`);--> statement-breakpoint
CREATE INDEX `project_public_order` ON `projects` (`status`,`deleted_at`,`sort_order`);--> statement-breakpoint
CREATE INDEX `project_featured_order` ON `projects` (`status`,`featured`,`sort_order`);--> statement-breakpoint
CREATE INDEX `services_display` ON `services` (`status`,`sort_order`);--> statement-breakpoint
CREATE INDEX `skills_display` ON `skills` (`group_id`,`visible`,`sort_order`);--> statement-breakpoint
CREATE INDEX `traffic_sessions_date` ON `traffic_sessions` (`created_at`);--> statement-breakpoint
CREATE INDEX `traffic_sessions_seen` ON `traffic_sessions` (`last_seen_at`);