export interface GoogleTaskList {
  id: string;
  title: string;
  updated?: string;
  selfLink?: string;
}

export interface GoogleTask {
  id: string;
  title: string;
  updated?: string;
  selfLink?: string;
  parent?: string;
  position?: string;
  notes?: string;
  status: 'needsAction' | 'completed';
  due?: string; // RFC 3339 timestamp
  completed?: string; // RFC 3339 timestamp
  deleted?: boolean;
  hidden?: boolean;
  starred?: boolean; // Google Tasks custom star field or UI representation
  isStarred?: boolean;
  links?: Array<{ url: string; type: string; description: string }>;
}

const BASE_URL = 'https://tasks.googleapis.com/tasks/v1';

async function fetchWithAuth(url: string, token: string, options: RequestInit = {}) {
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const response = await fetch(url, { ...options, headers });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Google Tasks API error (${response.status}): ${errorText}`);
  }
  if (response.status === 204) return null;
  return response.json();
}

export const googleTasksApi = {
  // Task Lists
  async getTaskLists(token: string): Promise<GoogleTaskList[]> {
    const data = await fetchWithAuth(`${BASE_URL}/users/@me/lists`, token);
    return data.items || [];
  },

  async createTaskList(token: string, title: string): Promise<GoogleTaskList> {
    return fetchWithAuth(`${BASE_URL}/users/@me/lists`, token, {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
  },

  async deleteTaskList(token: string, listId: string): Promise<void> {
    await fetchWithAuth(`${BASE_URL}/users/@me/lists/${listId}`, token, {
      method: 'DELETE',
    });
  },

  // Tasks
  async getTasks(token: string, listId: string): Promise<GoogleTask[]> {
    const url = `${BASE_URL}/lists/${encodeURIComponent(listId)}/tasks?showCompleted=true&showHidden=true`;
    const data = await fetchWithAuth(url, token);
    return data.items || [];
  },

  async createTask(
    token: string,
    listId: string,
    task: { title: string; notes?: string; due?: string; parent?: string }
  ): Promise<GoogleTask> {
    const body: Record<string, any> = {
      title: task.title,
      notes: task.notes || undefined,
    };

    if (task.due) {
      // Format to ISO 8601 string if not already
      body.due = new Date(task.due).toISOString();
    }

    if (task.parent) {
      body.parent = task.parent;
    }

    const url = `${BASE_URL}/lists/${encodeURIComponent(listId)}/tasks`;
    return fetchWithAuth(url, token, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  async updateTask(
    token: string,
    listId: string,
    taskId: string,
    updates: Partial<{
      title: string;
      notes: string;
      due: string | null;
      status: 'needsAction' | 'completed';
    }>
  ): Promise<GoogleTask> {
    const body: Record<string, any> = {};
    if (updates.title !== undefined) body.title = updates.title;
    if (updates.notes !== undefined) body.notes = updates.notes;
    if (updates.status !== undefined) {
      body.status = updates.status;
      if (updates.status === 'completed') {
        body.completed = new Date().toISOString();
      } else {
        body.completed = null;
      }
    }
    if (updates.due !== undefined) {
      body.due = updates.due ? new Date(updates.due).toISOString() : null;
    }

    const url = `${BASE_URL}/lists/${encodeURIComponent(listId)}/tasks/${encodeURIComponent(taskId)}`;
    return fetchWithAuth(url, token, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  async deleteTask(token: string, listId: string, taskId: string): Promise<void> {
    const url = `${BASE_URL}/lists/${encodeURIComponent(listId)}/tasks/${encodeURIComponent(taskId)}`;
    await fetchWithAuth(url, token, { method: 'DELETE' });
  },

  async clearCompletedTasks(token: string, listId: string): Promise<void> {
    const url = `${BASE_URL}/lists/${encodeURIComponent(listId)}/clear`;
    await fetchWithAuth(url, token, { method: 'POST' });
  },
};
