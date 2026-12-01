import type {
  AdminPermissions,
  AdminRole,
  Club,
  DatabaseBackup,
  NewsCategory,
  NewsItem,
  Player,
  PlayerPosition,
  PublicAdminAccount,
  SiteSettings,
} from '../types/wfcl';

export interface BootstrapPayload {
  settings: SiteSettings;
  news: NewsItem[];
  clubs: Club[];
  players: Player[];
  needsAdminSetup: boolean;
}

export interface AuthResponse {
  token: string;
  admin: PublicAdminAccount;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(code: string, status: number) {
    super(code);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    token?: string | null;
    body?: unknown;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(path, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    credentials: 'same-origin',
  });

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const errorCode =
      parsed &&
      typeof parsed === 'object' &&
      'error' in parsed &&
      typeof (parsed as { error: unknown }).error === 'string'
        ? (parsed as { error: string }).error
        : `HTTP_${response.status}`;
    throw new ApiError(errorCode, response.status);
  }

  return parsed as T;
}

export const wfclApi = {
  getBootstrap(): Promise<BootstrapPayload> {
    return apiRequest<BootstrapPayload>('/api/bootstrap');
  },

  setupFirstAdmin(input: {
    username: string;
    displayName: string;
    password: string;
  }): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/api/auth/setup', {
      method: 'POST',
      body: input,
    });
  },

  login(username: string, password: string): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: { username, password },
    });
  },

  updateSettings(
    token: string,
    patch: Partial<Omit<SiteSettings, 'id'>>
  ): Promise<SiteSettings> {
    return apiRequest<SiteSettings>('/api/settings', {
      method: 'PUT',
      token,
      body: patch,
    });
  },

  saveNews(
    token: string,
    input: {
      id?: string;
      title: string;
      summary: string;
      content: string;
      category: NewsCategory;
      featured: boolean;
      coverImageUrl: string | null;
      authorName: string;
    }
  ): Promise<NewsItem> {
    return apiRequest<NewsItem>('/api/news', {
      method: 'POST',
      token,
      body: input,
    });
  },

  deleteNews(token: string, id: string): Promise<{ deleted: boolean }> {
    return apiRequest<{ deleted: boolean }>(`/api/news/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      token,
    });
  },

  saveClub(
    token: string,
    input: {
      id?: string;
      name: string;
      shortCode: string;
      country: string;
      countryCode: string;
      crestUrl: string | null;
      managerName: string;
      managerPhotoUrl: string | null;
      foundedInfo: string;
    }
  ): Promise<Club> {
    return apiRequest<Club>('/api/clubs', {
      method: 'POST',
      token,
      body: input,
    });
  },

  deleteClub(token: string, id: string): Promise<{ deleted: boolean }> {
    return apiRequest<{ deleted: boolean }>(`/api/clubs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      token,
    });
  },

  savePlayer(
    token: string,
    input: {
      id?: string;
      clubId: string;
      name: string;
      nickname: string;
      position: PlayerPosition;
      shirtNumber: number | null;
      nationality: string;
      photoUrl: string | null;
      goals: number;
      assists: number;
      gamesPlayed: number;
      cleanSheets: number;
    }
  ): Promise<Player> {
    return apiRequest<Player>('/api/players', {
      method: 'POST',
      token,
      body: input,
    });
  },

  updatePlayerStats(
    token: string,
    id: string,
    stats: { goals: number; assists: number; gamesPlayed: number; cleanSheets: number }
  ): Promise<Player> {
    return apiRequest<Player>(`/api/players/${encodeURIComponent(id)}/stats`, {
      method: 'PATCH',
      token,
      body: stats,
    });
  },

  deletePlayer(token: string, id: string): Promise<{ deleted: boolean }> {
    return apiRequest<{ deleted: boolean }>(`/api/players/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      token,
    });
  },

  listAdmins(token: string): Promise<PublicAdminAccount[]> {
    return apiRequest<PublicAdminAccount[]>('/api/admins', {
      method: 'GET',
      token,
    });
  },

  createAdmin(
    token: string,
    input: {
      username: string;
      displayName: string;
      password: string;
      role: AdminRole;
      permissions: AdminPermissions;
    }
  ): Promise<PublicAdminAccount> {
    return apiRequest<PublicAdminAccount>('/api/admins', {
      method: 'POST',
      token,
      body: input,
    });
  },

  updateAdmin(
    token: string,
    id: string,
    patch: {
      displayName?: string;
      role?: AdminRole;
      permissions?: AdminPermissions;
      active?: boolean;
      newPassword?: string;
    }
  ): Promise<PublicAdminAccount> {
    return apiRequest<PublicAdminAccount>(`/api/admins/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      token,
      body: patch,
    });
  },

  changeOwnPassword(
    token: string,
    currentPassword: string,
    newPassword: string
  ): Promise<PublicAdminAccount> {
    return apiRequest<PublicAdminAccount>('/api/admins/me/password', {
      method: 'PATCH',
      token,
      body: { currentPassword, newPassword },
    });
  },

  deleteAdmin(token: string, id: string): Promise<{ deleted: boolean }> {
    return apiRequest<{ deleted: boolean }>(`/api/admins/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      token,
    });
  },

  exportBackup(token: string): Promise<DatabaseBackup> {
    return apiRequest<DatabaseBackup>('/api/backup/export', {
      method: 'GET',
      token,
    });
  },

  importBackup(token: string, backup: DatabaseBackup): Promise<{ imported: boolean }> {
    return apiRequest<{ imported: boolean }>('/api/backup/import', {
      method: 'POST',
      token,
      body: backup,
    });
  },

  fetchRobloxUser(
    token: string,
    username: string
  ): Promise<{ id: number; username: string; displayName: string; avatarUrl: string | null }> {
    return apiRequest(`/api/roblox/user/${encodeURIComponent(username)}`, {
      method: 'GET',
      token,
    });
  },
};
