ALTER TABLE tasks ADD COLUMN sort_rank double precision;

UPDATE tasks AS t
SET sort_rank = sub.rn * 1000.0
FROM (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY project_id, status
      ORDER BY created_at ASC, id ASC
    ) AS rn
  FROM tasks
) AS sub
WHERE t.id = sub.id;

ALTER TABLE tasks ALTER COLUMN sort_rank SET NOT NULL;

CREATE INDEX idx_tasks_project_status_sort ON tasks (project_id, status, sort_rank);
