import { TokenResponse, User } from "@/types/repoflag";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export function getStoredToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("repoflag_token");
}

export function setStoredToken(token: string | null): void {
    if (typeof window === "undefined") return;
    if (token) {
        localStorage.setItem("repoflag_token", token);
    } else {
        localStorage.removeItem("repoflag_token");
    }
}

export async function apiRequest<T>(
    path: string,
    options: RequestInit = {},
    token?: string | null
): Promise<T> {
    const authToken = token ?? getStoredToken();
    const headers = new Headers(options.headers);

    if (!headers.has("Content-Type") && !(options.body instanceof URLSearchParams)) {
        headers.set("Content-Type", "application/json");
    }

    if (authToken) {
        headers.set("Authorization", `Bearer ${authToken}`);
    }

    const response = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
    });

    if (!response.ok) {
        let detail = `Request failed (${response.status})`;
        try {
            const errBody = await response.json();
            if (errBody?.detail) {
                detail = typeof errBody.detail === "string" ? errBody.detail : JSON.stringify(errBody.detail);
            }
        } catch {
            // Ignore non-JSON error bodies
        }
        throw new Error(detail);
    }

    return response.json() as Promise<T>;
}

export async function loginWithEmail(email: string, password: string): Promise<TokenResponse> {
    // FastAPI OAuth2PasswordRequestForm expects form-urlencoded fields named 'username' and 'password'
    const formBody = new URLSearchParams();
    formBody.append("username", email);
    formBody.append("password", password);

    return apiRequest<TokenResponse>("/api/auth/login", {
        method: "POST",
        body: formBody,
    });
}

export async function registerAccount(email: string, password: string): Promise<User> {
    return apiRequest<User>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password }),
    });
}

export async function fetchCurrentUser(token?: string | null): Promise<User> {
    return apiRequest<User>("/api/auth/me", { method: "GET" }, token);
}