export interface User {
    id: number;
    email: string;
    role: string;
}

export interface TokenResponse {
    access_token: string;
    token_type: string;
}

export interface Repository {
    id: number;
    url: string;
    name?: string;
}

export interface ScanSummary {
    id: number;
    repository_id: number;
    status: string;
}

export interface RemediationPatch {
    explanation: string;
    vulnerable_code: string;
    fixed_code: string;
    unified_diff: string;
}

export interface RecommendResponse {
    finding_id: number;
    scanner: string;
    severity: string;
    file_path: string;
    line_number: number | null;
    remediation: RemediationPatch;
}

export interface ExplainResponse {
    finding_id: number;
    scanner: string;
    file_path: string;
    ai_explanation: string;
}

export interface Finding {
    id: number;
    scan_id: number;
    scanner_name: string;
    severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN" | string;
    file_path: string;
    line_number: number | null;
    description: string;
}