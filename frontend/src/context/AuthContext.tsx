"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { User } from "@/types/repoflag";
import {
    fetchCurrentUser,
    getStoredToken,
    loginWithEmail,
    registerAccount,
    setStoredToken,
} from "@/lib/api";

interface AuthContextValue {
    user: User | null;
    token: string | null;
    isLoading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (email: string, password: string) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);

    useEffect(() => {
        const existingToken = getStoredToken();
        if (!existingToken) {
            setIsLoading(false);
            return;
        }

        setToken(existingToken);
        fetchCurrentUser(existingToken)
            .then((profile) => setUser(profile))
            .catch(() => {
                setStoredToken(null);
                setToken(null);
                setUser(null);
            })
            .finally(() => setIsLoading(false));
    }, []);

    const login = useCallback(async (email: string, password: string) => {
        const data = await loginWithEmail(email, password);
        setStoredToken(data.access_token);
        setToken(data.access_token);
        const profile = await fetchCurrentUser(data.access_token);
        setUser(profile);
    }, []);

    const register = useCallback(async (email: string, password: string) => {
        await registerAccount(email, password);
        await login(email, password);
    }, [login]);

    const logout = useCallback(() => {
        setStoredToken(null);
        setToken(null);
        setUser(null);
    }, []);

    return (
        <AuthContext.Provider value={{ user, token, isLoading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error("useAuth must be used inside AuthProvider");
    }
    return ctx;
}