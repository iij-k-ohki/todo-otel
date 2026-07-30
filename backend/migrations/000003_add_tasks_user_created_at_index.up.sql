CREATE INDEX IF NOT EXISTS idx_tasks_user_id_created_at_id
    ON tasks (user_id, created_at, id);
