import type {
  CreateBookingDto,
  CreateRemittanceDto,
  CreateSupportTicketDto,
  LoginDto,
  SosAlertDto,
  TelemetryPingDto,
} from '@buktramco/schemas';
import type { AuthUser } from '@buktramco/types';

export interface TokenStorage {
  getAccessToken(): Promise<string | null>;
  getRefreshToken(): Promise<string | null>;
  setTokens(accessToken: string, refreshToken?: string | null): Promise<void>;
  clearTokens(): Promise<void>;
}

export interface AuthResponse {
  token: string;
  refreshToken?: string;
  user: AuthUser;
  permissions: string[];
}

export interface RealtimeMessage {
  event: string;
  payload?: Record<string, unknown>;
  timestamp?: string;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class MemoryTokenStorage implements TokenStorage {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  async getAccessToken(): Promise<string | null> {
    return this.accessToken;
  }

  async getRefreshToken(): Promise<string | null> {
    return this.refreshToken;
  }

  async setTokens(accessToken: string, refreshToken?: string | null): Promise<void> {
    this.accessToken = accessToken;
    if (refreshToken !== undefined) this.refreshToken = refreshToken;
  }

  async clearTokens(): Promise<void> {
    this.accessToken = null;
    this.refreshToken = null;
  }
}

export class BuktramcoApiClient {
  private readonly baseUrl: string;
  private readonly storage: TokenStorage;
  private refreshPromise: Promise<boolean> | null = null;

  constructor(options: { baseUrl: string; storage?: TokenStorage }) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.storage = options.storage || new MemoryTokenStorage();
  }

  getWsBaseUrl(): string {
    return this.baseUrl.replace(/^http:\/\//i, 'ws://').replace(/^https:\/\//i, 'wss://');
  }

  private async tryRefresh(): Promise<boolean> {
    if (this.refreshPromise) return this.refreshPromise;
    this.refreshPromise = (async () => {
      const refreshToken = await this.storage.getRefreshToken();
      if (!refreshToken) return false;
      try {
        const res = await fetch(`${this.baseUrl}/api/v1/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) {
          await this.storage.clearTokens();
          return false;
        }
        const data = (await res.json()) as AuthResponse;
        await this.storage.setTokens(data.token, data.refreshToken ?? null);
        return true;
      } catch {
        return false;
      } finally {
        this.refreshPromise = null;
      }
    })();
    return this.refreshPromise;
  }

  async request<T = Record<string, unknown>>(
    path: string,
    opts: { method?: string; body?: unknown; auth?: boolean; retryOn401?: boolean } = {},
  ): Promise<T> {
    const useAuth = opts.auth !== false;
    const retryOn401 = opts.retryOn401 !== false;
    const token = useAuth ? await this.storage.getAccessToken() : null;

    const res = await fetch(`${this.baseUrl}${path}`, {
      method: opts.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}),
    });

    if (res.status === 401 && useAuth && retryOn401) {
      const refreshed = await this.tryRefresh();
      if (refreshed) {
        return this.request<T>(path, { ...opts, retryOn401: false });
      }
    }

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      throw new ApiError(res.status, String(data.error || `Request failed (${res.status})`), data.details);
    }
    return data as T;
  }

  // --- Auth ---
  async login(dto: LoginDto): Promise<AuthResponse> {
    const res = await this.request<AuthResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: dto,
      auth: false,
    });
    await this.storage.setTokens(res.token, res.refreshToken ?? null);
    return res;
  }

  async logout(): Promise<void> {
    const refreshToken = await this.storage.getRefreshToken();
    try {
      await this.request('/api/v1/auth/logout', {
        method: 'POST',
        body: { refreshToken: refreshToken || undefined },
        retryOn401: false,
      });
    } finally {
      await this.storage.clearTokens();
    }
  }

  async me(): Promise<{ user: AuthUser; permissions: string[] }> {
    return this.request('/api/v1/auth/me');
  }

  async issueWsTicket(): Promise<{ ticket: string; expiresInSeconds: number }> {
    return this.request('/api/v1/auth/ws-ticket', { method: 'POST' });
  }

  // --- Passenger & Driver Bookings ---
  async listBookings(): Promise<{ bookings: Array<Record<string, any>> }> {
    return this.request('/api/v1/bookings');
  }

  async createBooking(dto: CreateBookingDto): Promise<{ booking: Record<string, any> }> {
    return this.request('/api/v1/bookings', { method: 'POST', body: dto });
  }

  // --- Driver Telemetry & Redis GEO ---
  async sendTelemetryPing(dto: TelemetryPingDto): Promise<{ ok: boolean; vehicleId: string; recordedAt: string }> {
    return this.request('/api/v1/telemetry/ping', { method: 'POST', body: dto });
  }

  // --- Remittances ---
  async listRemittances(): Promise<{ remittances: Array<Record<string, any>> }> {
    return this.request('/api/v1/remittances');
  }

  async submitRemittance(dto: CreateRemittanceDto): Promise<{ remittance: Record<string, any> }> {
    return this.request('/api/v1/remittances', { method: 'POST', body: dto });
  }

  // --- Support & Emergency SOS ---
  async createSupportTicket(dto: CreateSupportTicketDto): Promise<{ ticket: Record<string, any> }> {
    return this.request('/api/v1/support/tickets', { method: 'POST', body: dto });
  }

  async triggerSos(dto: SosAlertDto): Promise<{ ticket: Record<string, any> }> {
    return this.request('/api/v1/support/sos', { method: 'POST', body: dto });
  }

  /**
   * Opens an authenticated WebSocket connection using a single-use short-lived ticket
   * (`POST /api/v1/auth/ws-ticket`) so long-lived JWTs never appear in WS URLs.
   */
  async buildAuthenticatedWsUrl(): Promise<string> {
    const { ticket } = await this.issueWsTicket();
    return `${this.getWsBaseUrl()}/ws?ticket=${encodeURIComponent(ticket)}`;
  }
}
