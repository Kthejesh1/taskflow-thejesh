/**
 * Central route definitions: HTTP method + path template (`:param` segments).
 * Used by `apiService` to build URLs and choose the verb.
 */
export const API_URLS = {
  LOGIN: {
    method: "POST" as const,
    path: "/auth/login",
  },
  REGISTER: {
    method: "POST" as const,
    path: "/auth/register",
  },

  USERS_LIST: {
    method: "GET" as const,
    path: "/users",
  },

  PROJECTS_LIST: {
    method: "GET" as const,
    path: "/projects",
  },
  PROJECT_CREATE: {
    method: "POST" as const,
    path: "/projects",
  },
  PROJECT_GET: {
    method: "GET" as const,
    path: "/projects/:id",
  },
  PROJECT_UPDATE: {
    method: "PATCH" as const,
    path: "/projects/:id",
  },
  PROJECT_DELETE: {
    method: "DELETE" as const,
    path: "/projects/:id",
  },

  PROJECT_TASKS_LIST: {
    method: "GET" as const,
    path: "/projects/:projectId/tasks",
  },
  PROJECT_TASK_CREATE: {
    method: "POST" as const,
    path: "/projects/:projectId/tasks",
  },

  TASK_UPDATE: {
    method: "PATCH" as const,
    path: "/tasks/:id",
  },
  TASK_DELETE: {
    method: "DELETE" as const,
    path: "/tasks/:id",
  },
} as const;

export type ApiUrlKey = keyof typeof API_URLS;

export type EndpointDef = (typeof API_URLS)[ApiUrlKey];

/** Replace `:param` placeholders with encoded values. */
export function buildPath(
  template: string,
  pathParams: Record<string, string> = {},
): string {
  return template.replace(/:([a-zA-Z]+)/g, (_, key: string) => {
    const v = pathParams[key];
    if (v === undefined || v === "") {
      throw new Error(`Missing path param: ${key}`);
    }
    return encodeURIComponent(v);
  });
}
