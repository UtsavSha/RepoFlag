"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FolderGit2, Play, Plus, FileDown, RefreshCw } from "lucide-react";
import { apiRequest, getStoredToken } from "@/lib/api";
import { Repository } from "@/types/repoflag";

interface RepoScannerPanelProps {
    selectedRepoId: number | null;
    onSelectRepo: (repoId: number) => void;
    onScanCompleted: (scanId: number, repoId: number) => void;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export function RepoScannerPanel({
    selectedRepoId,
    onSelectRepo,
    onScanCompleted,
}: RepoScannerPanelProps) {
    const [repos, setRepos] = useState<Repository[]>([]);
    const [repoUrl, setRepoUrl] = useState("");
    const [latestScanId, setLatestScanId] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);
    const [scanningRepoId, setScanningRepoId] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);

    const loadRepositories = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await apiRequest<Repository[]>("/api/repositories/");
            setRepos(Array.isArray(data) ? data : []);
            if (Array.isArray(data) && data.length > 0 && selectedRepoId === null) {
                onSelectRepo(data[0].id);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load repositories");
        } finally {
            setLoading(false);
        }
    }, [onSelectRepo, selectedRepoId]);

    useEffect(() => {
        loadRepositories();
    }, [loadRepositories]);

    async function handleAddRepo(e: React.FormEvent) {
        e.preventDefault();
        if (!repoUrl.trim()) return;
        setError(null);
        try {
            const created = await apiRequest<Repository>(
                `/api/repositories/?repo_url=${encodeURIComponent(repoUrl.trim())}`,
                { method: "POST" }
            );
            setRepoUrl("");
            await loadRepositories();
            if (created?.id) {
                onSelectRepo(created.id);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to add repository");
        }
    }

    async function handleTriggerScan(repoId: number) {
        setScanningRepoId(repoId);
        setError(null);

        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 90000);

        try {
            const res = await apiRequest<{ scan_id?: number; id?: number }>(
                `/api/scans/trigger/${repoId}`,
                { method: "POST", signal: controller.signal }
            );
            const scanId = res.scan_id ?? res.id ?? 1;
            setLatestScanId(scanId);
            onScanCompleted(scanId, repoId);
        } catch (err) {
            if (err instanceof DOMException && err.name === "AbortError") {
                setError("Scan timed out after 90s. Check the FastAPI terminal to see if scanners are still running.");
            } else {
                setError(err instanceof Error ? err.message : "Scan failed");
            }
        } finally {
            window.clearTimeout(timeoutId);
            setScanningRepoId(null);
        }
    }

    async function handleDownloadReport(scanId: number) {
        setError(null);
        try {
            const token = getStoredToken();
            const response = await fetch(`${API_BASE}/api/scans/${scanId}/report/download`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            if (!response.ok) {
                throw new Error(`Report download failed (${response.status})`);
            }
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `repoflag_report_${scanId}.pdf`;
            a.click();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not download PDF report");
        }
    }

    return (
        <section className="rounded-3xl bg-white border border-[#d6d0c4] p-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#e5e0d5]">
                <div className="space-y-1">
                    <span className="inline-block rounded-md bg-[#fbe8e2] border border-[#f2c5b8] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#c84623]">
                        Step 01 · Targets
                    </span>
                    <div className="flex items-center gap-2">
                        <FolderGit2 className="h-4 w-4 text-[#e35d3b]" />
                        <h2 className="text-lg font-semibold tracking-tight text-[#111315]">
                            Repositories & Scan Runner
                        </h2>
                    </div>
                </div>

                <div className="flex items-center gap-2.5">
                    {latestScanId !== null && (
                        <button
                            type="button"
                            onClick={() => handleDownloadReport(latestScanId)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] hover:bg-stone-800 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
                        >
                            <FileDown className="h-3.5 w-3.5 text-[#e35d3b]" />
                            PDF Report (#{latestScanId})
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={loadRepositories}
                        className="text-xs font-medium text-stone-700 hover:text-[#111315] inline-flex items-center gap-1.5 rounded-full border border-[#cfc8ba] bg-[#f7f5f0] px-3.5 py-2 transition cursor-pointer"
                    >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Refresh
                    </button>
                </div>
            </div>

            <form onSubmit={handleAddRepo} className="flex flex-col sm:flex-row gap-3">
                <input
                    type="url"
                    required
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    placeholder="https://github.com/owner/repository"
                    className="flex-1 rounded-xl border border-[#cfc8ba] bg-[#f9f8f5] px-4 py-2.5 text-sm text-[#111315] placeholder:text-stone-400 focus:border-[#e35d3b] focus:bg-white focus:outline-none transition"
                />
                <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#e35d3b] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#cf4f2e] transition cursor-pointer"
                >
                    <Plus className="h-4 w-4" />
                    Add Repository
                </button>
            </form>

            {error && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
                    {error}
                </div>
            )}

            {loading ? (
                <p className="text-xs text-stone-500 py-2">Loading repositories...</p>
            ) : repos.length === 0 ? (
                <p className="text-xs text-stone-500 py-2">
                    No repositories added yet. Paste a GitHub URL above to get started.
                </p>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {repos.map((repo) => {
                        const active = repo.id === selectedRepoId;
                        return (
                            <div
                                key={repo.id}
                                className={`rounded-2xl border p-4 transition flex items-center justify-between gap-4 ${active
                                        ? "border-[#e35d3b] bg-[#fff7f4]"
                                        : "border-[#d6d0c4] bg-[#f9f8f5] hover:border-[#b8afa0]"
                                    }`}
                            >
                                <button
                                    type="button"
                                    onClick={() => onSelectRepo(repo.id)}
                                    className="text-left min-w-0 flex-1 cursor-pointer space-y-1"
                                >
                                    <div className="flex items-center gap-2">
                                        <span className="rounded-md bg-white border border-[#d6d0c4] px-2 py-0.5 text-[11px] font-mono font-semibold text-stone-700 tabular-nums">
                                            #{repo.id}
                                        </span>
                                        <span className="text-sm font-semibold text-[#111315] truncate">
                                            {repo.name || repo.url.split("/").slice(-1)[0]}
                                        </span>
                                    </div>
                                    <div className="text-xs text-stone-500 truncate">{repo.url}</div>
                                </button>

                                <button
                                    type="button"
                                    disabled={scanningRepoId === repo.id}
                                    onClick={() => handleTriggerScan(repo.id)}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-[#111315] bg-[#111315] hover:bg-stone-800 px-4 py-2 text-xs font-medium text-white disabled:opacity-50 shrink-0 transition cursor-pointer"
                                >
                                    <Play className="h-3.5 w-3.5 text-[#e35d3b]" />
                                    {scanningRepoId === repo.id ? "Scanning..." : "Scan"}
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}