-- Índices de performance para consultas frequentes (Fase 6)
CREATE INDEX IF NOT EXISTS tasks_status_idx ON tasks(status);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS tasks_due_date_idx ON tasks(due_date);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS tasks_completed_at_idx ON tasks(completed_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS tasks_project_idx ON tasks(project_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS tasks_goal_idx ON tasks(goal_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS tasks_area_idx ON tasks(area_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS tasks_category_idx ON tasks(category_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS tasks_deleted_at_idx ON tasks(deleted_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS projects_status_idx ON projects(status);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS projects_due_date_idx ON projects(due_date);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS goals_status_idx ON goals(status);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS goals_target_date_idx ON goals(target_date);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS habit_logs_habit_idx ON habit_logs(habit_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS habit_logs_date_idx ON habit_logs(date);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS routine_logs_routine_idx ON routine_logs(routine_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS routine_logs_date_idx ON routine_logs(date);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS calendar_events_date_idx ON calendar_events(date);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS notes_updated_idx ON notes(updated_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS notes_folder_idx ON notes(folder_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS finance_tx_date_idx ON finance_transactions(date);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS finance_tx_type_idx ON finance_transactions(type);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS finance_tx_account_idx ON finance_transactions(account_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS finance_tx_category_idx ON finance_transactions(category_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS finance_tx_status_idx ON finance_transactions(status);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS finance_tx_invoice_idx ON finance_transactions(invoice_month);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS finance_payables_due_idx ON finance_payables(due_date);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS finance_payables_status_idx ON finance_payables(status);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS finance_receivables_due_idx ON finance_receivables(due_date);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS finance_budgets_month_idx ON finance_budgets(month);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS finance_card_charges_card_idx ON finance_card_charges(card_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS finance_card_charges_month_idx ON finance_card_charges(invoice_month);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS finance_card_purchases_card_idx ON finance_card_purchases(card_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS taggings_entity_idx ON taggings(entity_type, entity_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS saved_links_created_idx ON saved_links(created_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS journal_entries_date_idx ON journal_entries(date);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS inbox_items_status_idx ON inbox_items(status);
