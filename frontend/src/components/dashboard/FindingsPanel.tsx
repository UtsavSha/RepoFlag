"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ShieldAlert, Sparkles, Wrench, Copy, Check, ListFilter } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { ExplainResponse, Finding, RecommendResponse } from "@/types/repoflag";
import { CodeComparisonView } from "@/components/dashboard/CodeComparisonView";

interface FindingsPanelProps {
    activeScanId: number | null;
}

export function FindingsPanel({ activeScanId }: FindingsPanelProps) {
    const [scanIdInput, setScanIdInput] = useState(activeScanId ? String(activeScanId) : "1");
    const [findings, setFindings] = useState<Finding[]>([]);
    const [loadingFindings, setLoadingFindings] = useState(false);

    const [severityFilter, setSeverityFilter] = useState<string>("ALL");
    const [searchQuery, setSearchQuery] = useState("");

    const [findingIdInput, setFindingIdInput] = useState("");
    const [explanation, setExplanation] = useState<string | null>(null);
    const [recommendation, setRecommendation] = useState<RecommendResponse | null>(null);
    const [busyAction, setBusyAction] = useState<"explain" | "recommend" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);

    const loadFindingsForScan = useCallback(async (targetScanId: number) => {
        if (!targetScanId || targetScanId <= 0) return;
        setLoadingFindings(true);
        setError(null);
        try {
            const data = await apiRequest<Finding[]>(`/api/scans/${targetScanId}/findings`);
            const list = Array.isArray(data) ? data : [];
            setFindings(list);
            if (list.length > 0) {
                setFindingIdInput(String(list[0].id));
            }
        } catch (err) {
            setFindings([]);
            setError(err instanceof Error ? err.message : "Failed to load scan findings");
        } finally {
            setLoadingFindings(false);
        }
    }, []);

    useEffect(() => {
        if (activeScanId !== null) {
            setScanIdInput(String(activeScanId));
            loadFindingsForScan(activeScanId);
        }
    }, [activeScanId, loadFindingsForScan]);

    const filteredFindings = findings.filter((item) => {
        const matchesSeverity =
            severityFilter === "ALL" || item.severity.toUpperCase() === severityFilter;
        const q = searchQuery.trim().toLowerCase();
        const matchesQuery =
            !q ||
            item.file_path.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            item.scanner_name.toLowerCase().includes(q);
        return matchesSeverity && matchesQuery;
    });

    const parsedFindingId = Number(findingIdInput);

    async function handleExplain() {
        if (!parsedFindingId || parsedFindingId <= 0) {
            setError("Select a finding from the list or enter a valid Finding ID.");
            return;
        }
        setBusyAction("explain");
        setError(null);
        try {
            const res = await apiRequest<ExplainResponse>(`/api/ai/explain/${parsedFindingId}`);
            setExplanation(res.ai_explanation);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to explain finding");
        } finally {
            setBusyAction(null);
        }
    }

    async function handleRecommend() {
        if (!parsedFindingId || parsedFindingId <= 0) {
            setError("Select a finding from the list or enter a valid Finding ID.");
            return;
        }
        setBusyAction("recommend");
        setError(null);
        try {
            const res = await apiRequest<RecommendResponse>(`/api/ai/recommend/${parsedFindingId}`);
            setRecommendation(res);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to generate AI fix");
        } finally {
            setBusyAction(null);
        }
    }

    function handleCopyDiff() {
        const text =
            recommendation?.remediation?.unified_diff ||
            recommendation?.remediation?.fixed_code ||
            "";
        if (!text) return;
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    }

    return (
        <section className="rounded-3xl bg-white border border-[#d6d0c4] p-7 space-y-6">
            {/* Header + Scan Selector */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#e5e0d5]">
                <div className="space-y-1">
                    <span className="inline-block rounded-md bg-[#fbe8e2] border border-[#f2c5b8] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#c84623]">
                        Step 02 · Triage & Fixes
                    </span>
                    <div className="flex items-center gap-2">
                        <ShieldAlert className="h-4 w-4 text-[#e35d3b]" />
                        <h2 className="text-lg font-semibold tracking-tight text-[#111315]">
                            Vulnerability Triage & AI Remediation
                        </h2>
                    </div>
                </div>

                <div className="flex items-center gap-2.5">
                    <label className="text-xs font-medium text-stone-600">Scan ID:</label>
                    <input
                        type="number"
                        min={1}
                        value={scanIdInput}
                        onChange={(e) => setScanIdInput(e.target.value)}
                        className="w-24 rounded-xl border border-[#cfc8ba] bg-[#f9f8f5] px-3 py-2 text-xs font-medium text-[#111315] tabular-nums focus:border-[#e35d3b] focus:bg-white focus:outline-none"
                    />
                    <button
                        type="button"
                        onClick={() => loadFindingsForScan(Number(scanIdInput))}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#cfc8ba] bg-[#f7f5f0] hover:border-[#b8afa0] px-4 py-2 text-xs font-medium text-[#111315] transition cursor-pointer"
                    >
                        <ListFilter className="h-3.5 w-3.5 text-[#e35d3b]" />
                        Load Findings
                    </button>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    {["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"].map((sev) => {
                        const count =
                            sev === "ALL"
                                ? findings.length
                                : findings.filter((f) => f.severity.toUpperCase() === sev).length;
                        const active = severityFilter === sev;

                        return (
                            <button
                                key={sev}
                                type="button"
                                onClick={() => setSeverityFilter(sev)}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition tabular-nums cursor-pointer ${active
                                        ? "border-[#e35d3b] bg-[#fbe8e2] text-[#c84623] font-semibold"
                                        : "border-[#d6d0c4] bg-[#f9f8f5] text-stone-700 hover:border-[#b8afa0] hover:bg-white"
                                    }`}
                            >
                                {sev} ({count})
                            </button>
                        );
                    })}
                </div>

                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search file, scanner, or issue..."
                    className="w-full md:w-64 rounded-xl border border-[#cfc8ba] bg-[#f9f8f5] px-3.5 py-2 text-xs text-[#111315] placeholder:text-stone-400 focus:border-[#e35d3b] focus:bg-white focus:outline-none transition"
                />
            </div>

            {/* Findings List */}
            <div className="rounded-2xl border border-[#d6d0c4] bg-[#f9f8f5] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs font-medium text-stone-600 tabular-nums">
                    <span>
                        {loadingFindings
                            ? "Loading findings..."
                            : `Findings (${filteredFindings.length}) — click a row to select its ID`}
                    </span>
                </div>

                {filteredFindings.length === 0 && !loadingFindings ? (
                    <p className="text-xs text-stone-500 py-3">
                        {findings.length === 0
                            ? "No findings loaded yet. Run a scan or click Load Findings for a Scan ID."
                            : "No findings match the active severity or search filter."}
                    </p>
                ) : (
                    <div className="max-h-72 overflow-y-auto space-y-2.5 pr-1">
                        {filteredFindings.map((item) => {
                            const selected = String(item.id) === findingIdInput;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => {
                                        setFindingIdInput(String(item.id));
                                        setExplanation(null);
                                        setRecommendation(null);
                                    }}
                                    className={`w-full text-left rounded-xl border p-3.5 transition cursor-pointer ${selected
                                            ? "border-[#e35d3b] bg-white ring-1 ring-[#e35d3b]/25"
                                            : "border-[#d6d0c4] bg-white hover:border-[#b8afa0]"
                                        }`}
                                >
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                        <span className="font-mono font-semibold text-[#111315] tabular-nums">
                                            #{item.id} · {item.scanner_name}
                                        </span>
                                        <span className="px-2.5 py-0.5 rounded-full bg-[#fbe8e2] border border-[#f2c5b8] text-[10px] font-semibold uppercase tracking-wider text-[#c84623]">
                                            {item.severity}
                                        </span>
                                    </div>
                                    <div className="text-xs font-mono text-stone-500 mt-1 truncate">
                                        {item.file_path}
                                        {item.line_number ? ` : Line ${item.line_number}` : ""}
                                    </div>
                                    <div className="text-xs text-stone-700 mt-1.5 leading-relaxed">
                                        {item.description}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Selected Finding Action Bar */}
            <div className="rounded-2xl border border-[#d6d0c4] bg-[#f9f8f5] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <label className="text-xs font-semibold text-stone-700">Selected Finding ID:</label>
                    <input
                        type="number"
                        min={1}
                        value={findingIdInput}
                        onChange={(e) => setFindingIdInput(e.target.value)}
                        placeholder="e.g. 18"
                        className="w-24 rounded-xl border border-[#cfc8ba] bg-white px-3 py-2 text-xs font-medium text-[#111315] tabular-nums focus:border-[#e35d3b] focus:outline-none"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={handleExplain}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#cfc8ba] bg-white hover:border-[#b8afa0] px-4 py-2 text-xs font-medium text-[#111315] disabled:opacity-50 transition cursor-pointer"
                    >
                        <Sparkles className="h-3.5 w-3.5 text-[#e35d3b]" />
                        {busyAction === "explain" ? "Explaining..." : "AI Explain"}
                    </button>

                    <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={handleRecommend}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#e35d3b] hover:bg-[#cf4f2e] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 transition cursor-pointer"
                    >
                        <Wrench className="h-3.5 w-3.5" />
                        {busyAction === "recommend" ? "Generating Fix..." : "AI Auto-Fix"}
                    </button>
                </div>
            </div>

            {error && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
                    {error}
                </div>
            )}

            {explanation && (
                <div className="rounded-2xl border border-[#cfc8ba] bg-[#f9f8f5] p-5 space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#c84623]">
                        AI Security Explanation
                    </div>
                    <p className="text-xs text-stone-700 leading-relaxed whitespace-pre-wrap">
                        {explanation}
                    </p>
                </div>
            )}

            {recommendation && (
                <div className="rounded-2xl border border-[#cfc8ba] bg-[#f9f8f5] p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#e5e0d5]">
                        <div className="text-xs text-stone-700">
                            <span className="font-semibold text-[#111315]">{recommendation.file_path}</span>
                            {recommendation.line_number ? ` : Line ${recommendation.line_number}` : ""}
                            <span className="ml-2 px-2.5 py-0.5 rounded-full bg-[#fbe8e2] border border-[#f2c5b8] text-[10px] font-semibold uppercase tracking-wider text-[#c84623]">
                                {recommendation.severity}
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={handleCopyDiff}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#cfc8ba] bg-white px-3.5 py-1.5 text-xs font-medium text-[#111315] hover:border-[#b8afa0] transition cursor-pointer"
                        >
                            {copied ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                                <Copy className="h-3.5 w-3.5" />
                            )}
                            {copied ? "Copied" : "Copy Patch"}
                        </button>
                    </div>

                    <p className="text-xs text-stone-700 leading-relaxed">
                        {recommendation.remediation.explanation}
                    </p>

                    <CodeComparisonView
                        patch={recommendation.remediation}
                        filePath={recommendation.file_path}
                    />
                </div>
            )}
        </section>
    );
}