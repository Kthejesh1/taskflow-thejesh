-- Test user: test@example.com / password123 (bcrypt cost 12)
INSERT INTO users (id, name, email, password, created_at)
VALUES (
    'a0000000-0000-4000-8000-000000000001',
    'Test User',
    'test@example.com',
    '$2b$12$ygX80LtHohD1O7gNd/fs1./k5TPYq4QWDke74HmSpdj8WfyGxcE2q',
    '2026-01-01T10:00:00Z'::timestamptz
  );

INSERT INTO projects (id, name, description, owner_id, created_at)
VALUES (
    'b0000000-0000-4000-8000-000000000001',
    'Sample project',
    'Seeded project for reviewers',
    'a0000000-0000-4000-8000-000000000001',
    '2026-01-02T10:00:00Z'::timestamptz
  );

INSERT INTO tasks (
    id,
    title,
    description,
    status,
    priority,
    project_id,
    assignee_id,
    due_date,
    created_at,
    updated_at,
    created_by
  )
VALUES (
    'c0000000-0000-4000-8000-000000000001',
    'Draft project brief',
    'Outline goals',
    'todo',
    'medium',
    'b0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000001',
    '2026-04-20',
    '2026-01-03T10:00:00Z'::timestamptz,
    '2026-01-03T10:00:00Z'::timestamptz,
    'a0000000-0000-4000-8000-000000000001'
  ),
  (
    'c0000000-0000-4000-8000-000000000002',
    'Design homepage',
    NULL,
    'in_progress',
    'high',
    'b0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000001',
    NULL,
    '2026-01-03T11:00:00Z'::timestamptz,
    '2026-01-03T11:00:00Z'::timestamptz,
    'a0000000-0000-4000-8000-000000000001'
  ),
  (
    'c0000000-0000-4000-8000-000000000003',
    'Ship MVP',
    NULL,
    'done',
    'low',
    'b0000000-0000-4000-8000-000000000001',
    NULL,
    NULL,
    '2026-01-04T10:00:00Z'::timestamptz,
    '2026-01-04T10:00:00Z'::timestamptz,
    'a0000000-0000-4000-8000-000000000001'
  );
