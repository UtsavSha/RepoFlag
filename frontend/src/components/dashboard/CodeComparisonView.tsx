"use client";

import React from "react";
import { RemediationPatch } from "@/types/repoflag";

interface CodeComparisonViewProps {
    patch: RemediationPatch;
    filePath?: string;
}

interface DiffLine {
    type: "removed" | "added" | "context" | "meta";
    content: string;
}

function parseDiffLines(unifiedDiff: string): DiffLine[] {
    return unifiedDiff.split("\n").map((rawLine) => {
        if (
            rawLine.startsWith("---") ||
            rawLine.startsWith("+++") ||
            rawLine.startsWith("@@")
        ) {
            return { type: "meta", content: rawLine };
        }
        if (rawLine.startsWith("-")) {
            return { type: "removed", content: rawLine.slice(1) };
        }
        if (rawLine.startsWith("+")) {
            return { type: "added", content: rawLine.slice(1) };
        }
        return {
            type: "context",
            content: rawLine.startsWith(" ") ? rawLine.slice(1) : rawLine,
        };
    });
}

export function CodeComparisonView({ patch, filePath }: CodeComparisonViewProps) {
    const cleanVulnerable = (patch.vulnerable_code || "")
        .replace(/^\s*\d+:\s?/gm, "")
        .trim();
    const cleanFixed = (patch.fixed_code || "").trim();

    const parsedLines = patch.unified_diff ? parseDiffLines(patch.unified_diff) : [];
    const removedLines = parsedLines.filter((l) => l.type === "removed");
    const addedLines = parsedLines.filter((l) => l.type === "added");

    const summaryParts: string[] = [];
    if (removedLines.length > 0) {
        summaryParts.push(
            `removes ${removedLines.length} line${removedLines.length > 1 ? "s" : ""} (${removedLines
                .map((l) => l.content.trim())
                .filter(Boolean)
                .join(", ")})`
        );
    }
    if (addedLines.length > 0) {
        summaryParts.push(
            `adds ${addedLines.length} line${addedLines.length > 1 ? "s" : ""} (${addedLines
                .map((l) => l.content.trim())
                .filter(Boolean)
                .join(", ")})`
        );
    }

    const changeSummary =
        summaryParts.length > 0
            ? `This patch ${summaryParts.join(" and ")} in ${filePath || "the target file"}.`
            : null;

    return (
        <div className="space-y-4 pt-2">
            {changeSummary && (
                <div className="rounded-2xl border border-[#cfc8ba] bg-white px-4 py-3 text-xs text-stone-700">
                    <span className="font-semibold text-[#c84623]">Change Summary: </span>
                    {changeSummary}
                </div>
            )}

            {/* Side-by-side before/after code */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-2xl border-2 border-red-400/70 bg-[#14171a] p-4">
                    <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-stone-800">
                        <span className="text-xs font-semibold text-red-300">Before (Vulnerable)</span>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-red-400">
                            Original
                        </span>
                    </div>
                    <pre className="text-xs font-mono text-red-100/90 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                        {cleanVulnerable || "No original code snippet available."}
                    </pre>
                </div>

                <div className="rounded-2xl border-2 border-emerald-400/70 bg-[#14171a] p-4">
                    <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-stone-800">
                        <span className="text-xs font-semibold text-emerald-300">After (Patched)</span>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                            Recommended
                        </span>
                    </div>
                    <pre className="text-xs font-mono text-emerald-100/90 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                        {cleanFixed || "No patched code returned."}
                    </pre>
                </div>
            </div>

            {/* Annotated line-by-line diff */}
            {parsedLines.length > 0 && (
                <div className="rounded-2xl border border-[#2f363f] bg-[#14171a] overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-[#2b3138] bg-[#1c2127] flex items-center justify-between text-xs text-stone-300">
                        <span className="font-semibold text-white">Annotated Line Changes</span>
                        <div className="flex items-center gap-4 text-[11px] font-mono">
                            <span className="text-red-400">- Removed</span>
                            <span className="text-emerald-400">+ Added</span>
                        </div>
                    </div>
                    <div className="divide-y divide-[#23282f] font-mono text-xs overflow-x-auto">
                        {parsedLines
                            .filter((line) => line.type !== "meta")
                            .map((line, idx) => {
                                if (line.type === "removed") {
                                    return (
                                        <div
                                            key={idx}
                                            className="flex items-start gap-3 bg-red-950/50 text-red-200 px-4 py-2"
                                        >
                                            <span className="select-none font-bold text-red-400 w-3 shrink-0">-</span>
                                            <span className="whitespace-pre">{line.content || " "}</span>
                                        </div>
                                    );
                                }
                                if (line.type === "added") {
                                    return (
                                        <div
                                            key={idx}
                                            className="flex items-start gap-3 bg-emerald-950/50 text-emerald-200 px-4 py-2"
                                        >
                                            <span className="select-none font-bold text-emerald-400 w-3 shrink-0">+</span>
                                            <span className="whitespace-pre">{line.content || " "}</span>
                                        </div>
                                    );
                                }
                                return (
                                    <div
                                        key={idx}
                                        className="flex items-start gap-3 text-stone-400 px-4 py-2"
                                    >
                                        <span className="select-none text-stone-600 w-3 shrink-0"> </span>
                                        <span className="whitespace-pre">{line.content || " "}</span>
                                    </div>
                                );
                            })}
                    </div>
                </div>
            )}
        </div>
    );
}