"use client";

import React, { useState } from "react";
import { ShieldCheck, Lock, Mail, ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function AuthForm() {
    const { login, register } = useAuth();
    const [mode, setMode] = useState<"login" | "register">("login");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setSubmitting(true);

        try {
            if (mode === "login") {
                await login(email.trim(), password);
            } else {
                await register(email.trim(), password);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Authentication failed");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="min-h-screen bg-[#f4f2ee] text-[#111315] flex flex-col items-center justify-center p-6">
            {/* Top Floating Pill */}
            <div className="mb-6 inline-flex items-center gap-3 rounded-full bg-white border border-stone-200/90 px-4 py-2 shadow-sm">
                <span className="h-7 w-7 rounded-full bg-[#111315] text-white text-xs font-semibold flex items-center justify-center">
                    RF
                </span>
                <span className="text-xs font-semibold tracking-wide uppercase text-stone-800">
                    RepoFlag Security Studio
                </span>
                <span className="rounded-full bg-[#fbe8e2] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#d44e2a]">
                    AI Patching
                </span>
            </div>

            {/* Main Auth Card */}
            <div className="w-full max-w-md rounded-3xl bg-white border border-stone-200/80 p-8 shadow-[0_16px_48px_rgba(17,19,21,0.06)]">
                <div className="inline-flex items-center gap-1.5 rounded-md bg-[#fbe8e2] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#d44e2a] mb-3">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    From Scan to Verified Fix
                </div>

                <h1 className="text-2xl font-semibold tracking-tight text-[#111315]">
                    {mode === "login" ? "Welcome back." : "Create workspace."}
                </h1>
                <p className="text-xs text-stone-500 mt-1 mb-6 leading-relaxed">
                    Scan repositories, triage vulnerabilities, and inspect AI-generated patches in one calm workspace.
                </p>

                <div className="grid grid-cols-2 gap-1 rounded-full bg-[#f4f2ee] p-1 border border-stone-200/80 mb-6">
                    <button
                        type="button"
                        onClick={() => {
                            setMode("login");
                            setError(null);
                        }}
                        className={`py-1.5 text-xs font-medium rounded-full transition cursor-pointer ${mode === "login"
                                ? "bg-white text-[#111315] shadow-xs"
                                : "text-stone-500 hover:text-[#111315]"
                            }`}
                    >
                        Sign In
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setMode("register");
                            setError(null);
                        }}
                        className={`py-1.5 text-xs font-medium rounded-full transition cursor-pointer ${mode === "register"
                                ? "bg-white text-[#111315] shadow-xs"
                                : "text-stone-500 hover:text-[#111315]"
                            }`}
                    >
                        Create Account
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-medium text-stone-700 mb-1.5">Email</label>
                        <div className="relative">
                            <Mail className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@company.dev"
                                className="w-full rounded-xl border border-stone-200 bg-[#faf9f7] pl-10 pr-3.5 py-2.5 text-sm text-[#111315] placeholder:text-stone-400 focus:border-[#e35d3b] focus:bg-white focus:outline-none transition"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-stone-700 mb-1.5">Password</label>
                        <div className="relative">
                            <Lock className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••••••"
                                className="w-full rounded-xl border border-stone-200 bg-[#faf9f7] pl-10 pr-3.5 py-2.5 text-sm text-[#111315] placeholder:text-stone-400 focus:border-[#e35d3b] focus:bg-white focus:outline-none transition"
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#e35d3b] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#cf4f2e] disabled:opacity-50 transition cursor-pointer"
                    >
                        {submitting
                            ? "Authenticating..."
                            : mode === "login"
                                ? "Continue to Console"
                                : "Register & Continue"}
                        <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                </form>
            </div>
        </div>
    );
}