/**
 * Client HTTP centralisé pour la plateforme SOA SIGA
 * Gère les headers, les tokens JWT, les codes d'erreurs (200, 201, 400, 404, 409)
 * et assure un repli transparent (offline fallback) si le serveur backend n'est pas actif.
 */

const API_BASE_URL = "http://localhost:5000/api/v1";

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode: number;
}

export class ApiClient {
  private static tokenKey = "academia_auth_token";

  public static getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  public static setToken(token: string): void {
    localStorage.setItem(this.tokenKey, token);
  }

  public static clearToken(): void {
    localStorage.removeItem(this.tokenKey);
  }

  private static getHeaders(): HeadersInit {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    const token = this.getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    return headers;
  }

  /**
   * Vérifie si le serveur backend et la base MongoDB sont opérationnels
   */
  public static async checkBackendHealth(): Promise<{ isOnline: boolean; dbConnected: boolean }> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1500);
      const res = await fetch("http://localhost:5000/health", {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (!res.ok) return { isOnline: false, dbConnected: false };
      const data = await res.json();
      return {
        isOnline: true,
        dbConnected: data.database?.connected === true,
      };
    } catch {
      return { isOnline: false, dbConnected: false };
    }
  }

  /**
   * Requête HTTP générique avec gestion fine des statuts d'erreurs
   */
  public static async request<T = any>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = endpoint.startsWith("http") ? endpoint : `${API_BASE_URL}${endpoint}`;
    
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          ...this.getHeaders(),
          ...options.headers,
        },
      });

      const statusCode = response.status;
      let responseData: any = null;

      try {
        responseData = await response.json();
      } catch {
        responseData = null;
      }

      if (!response.ok) {
        return {
          success: false,
          error: responseData?.error || responseData?.message || `Erreur serveur HTTP ${statusCode}`,
          statusCode,
        };
      }

      return {
        success: true,
        data: responseData as T,
        statusCode,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || "Impossible de joindre le serveur backend",
        statusCode: 0,
      };
    }
  }

  public static get<T = any>(endpoint: string) {
    return this.request<T>(endpoint, { method: "GET" });
  }

  public static post<T = any>(endpoint: string, body?: any) {
    return this.request<T>(endpoint, {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public static put<T = any>(endpoint: string, body?: any) {
    return this.request<T>(endpoint, {
      method: "PUT",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public static patch<T = any>(endpoint: string, body?: any) {
    return this.request<T>(endpoint, {
      method: "PATCH",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public static delete<T = any>(endpoint: string) {
    return this.request<T>(endpoint, { method: "DELETE" });
  }
}
