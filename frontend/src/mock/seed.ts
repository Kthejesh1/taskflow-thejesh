import type { Project, Task, User } from './types'

const ISO = () => new Date().toISOString()

export const SEED_USER_ID = '11111111-1111-1111-1111-111111111111'
export const SEED_PROJECT_ID = '22222222-2222-2222-2222-222222222222'

export const seedUsers: User[] = [
  {
    id: SEED_USER_ID,
    name: 'Test User',
    email: 'test@example.com',
    password: 'password123',
    created_at: ISO(),
  },
]

export const seedProjects: Project[] = [
  {
    id: SEED_PROJECT_ID,
    name: 'Sample project',
    description: 'Seeded project for reviewers',
    owner_id: SEED_USER_ID,
    created_at: ISO(),
  },
]

export const seedTasks: Task[] = [
  {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    title: 'Draft project brief',
    description: 'Outline goals and scope',
    status: 'todo',
    priority: 'medium',
    project_id: SEED_PROJECT_ID,
    assignee_id: null,
    due_date: '2026-04-20',
    created_at: ISO(),
    updated_at: ISO(),
    created_by: SEED_USER_ID,
    sort_rank: 1000,
  },
  {
    id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    title: 'Design homepage',
    description: null,
    status: 'in_progress',
    priority: 'high',
    project_id: SEED_PROJECT_ID,
    assignee_id: SEED_USER_ID,
    due_date: '2026-04-15',
    created_at: ISO(),
    updated_at: ISO(),
    created_by: SEED_USER_ID,
    sort_rank: 1000,
  },
  {
    id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
    title: 'Ship MVP',
    description: null,
    status: 'done',
    priority: 'low',
    project_id: SEED_PROJECT_ID,
    assignee_id: null,
    due_date: null,
    created_at: ISO(),
    updated_at: ISO(),
    created_by: SEED_USER_ID,
    sort_rank: 1000,
  },
]
