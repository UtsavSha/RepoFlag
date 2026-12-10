"use client";

import { useState } from "react";
import { LogOut, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AuthForm } from "@/components/auth/AuthForm";
import { RepoScannerPanel } from "@/components/dashboard/RepoScannerPanel";
import { FindingsPanel } from "@/components/dashboard/FindingsPanel";

export default function HomePage() {
  const { user, isLoading, logout } = useAuth();
  const [selectedRepoId, setSelectedRepoId] = useState<number | null>(null);
  const [activeScanId, setActiveScanId] = useState<number | null>(null);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f2efe9] text-stone-600 flex items-center justify-center text-sm">
        Preparing workspace...
      </div>
    );
  }

  if (!user) {
    return <AuthForm />;
  }

  return (
    <div className="min-h-screen bg-[#f2efe9] text-[#111315] pb-14">
      {/* Top Bar */}
      <div className="pt-5 px-6">
        <header className="max-w-6xl mx-auto rounded-full bg-white border border-[#d6d0c4] px-6 py-3 shadow-xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="h-8 w-8 rounded-full bg-[#111315] text-white text-xs font-semibold flex items-center justify-center">
              RF
            </span>
            <span className="font-semibold tracking-tight text-sm text-[#111315]">
              RepoFlag
            </span>
            <span className="hidden sm:inline-block rounded-full bg-[#fbe8e2] border border-[#f2c5b8] px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#c84623]">
              Security Studio
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-[#f7f5f0] border border-[#d6d0c4] px-3.5 py-1 text-xs text-stone-700">
              <ShieldCheck className="h-3.5 w-3.5 text-[#e35d3b]" />
              {user.email}
            </span>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] border border-[#111315] px-4 py-1.5 text-xs font-medium text-white hover:bg-stone-800 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </header>
      </div>

      <main className="max-w-6xl mx-auto px-6 pt-8 space-y-8">
        {/* Heading + Balanced 3-Card Summary Strip */}
        <div className="space-y-5">
          <div className="space-y-1.5">
            <span className="inline-block rounded-md bg-[#fbe8e2] border border-[#f2c5b8] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#c84623]">
              Code Security & Remediation
            </span>
            <h1 className="text-3xl font-semibold tracking-tight text-[#111315]">
              Security Intelligence. Built for Shipping Teams.
            </h1>
            <p className="text-sm text-stone-600 max-w-2xl">
              Select a repository, run a scan, filter findings by severity, and review side-by-side patches with clear line changes.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white border border-[#d6d0c4] px-5 py-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Active Repository
              </div>
              <div className="text-2xl font-semibold text-[#111315] mt-1 tabular-nums">
                {selectedRepoId !== null ? `Repository #${selectedRepoId}` : "None Selected"}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#d6d0c4] px-5 py-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Latest Scan ID
              </div>
              <div className="text-2xl font-semibold text-[#d44e2a] mt-1 tabular-nums">
                {activeScanId !== null ? `Scan #${activeScanId}` : "No Scan Yet"}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#d6d0c4] px-5 py-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Operator Role
              </div>
              <div className="text-2xl font-semibold text-[#111315] mt-1 uppercase">
                {user.role}
              </div>
            </div>
          </div>
        </div>

        {/* Step 1: Repositories & Scan Controls */}
        <RepoScannerPanel
          selectedRepoId={selectedRepoId}
          onSelectRepo={setSelectedRepoId}
          onScanCompleted={(scanId, repoId) => {
            setActiveScanId(scanId);
            setSelectedRepoId(repoId);
          }}
        />

        {/* Step 2: Findings Triage & AI Remediation Studio */}
        <FindingsPanel activeScanId={activeScanId} />
      </main>
    </div>
  );
}