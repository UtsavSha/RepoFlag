import os
import re
import time
import urllib.request
from typing import Optional, Dict, Any
from google import genai
from google.genai import types

from app.core.config import settings

# Primary model configured for your environment (overridable via settings.GEMINI_MODEL if present)
MODEL_NAME = getattr(settings, "GEMINI_MODEL", None) or "gemini-3.5-flash-lite"
FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-4-hydrogen"]


def extract_code_snippet(
    repo_url: str,
    file_path: str,
    line_number: Optional[int],
    raw_data: Optional[Dict[str, Any]] = None,
    context_lines: int = 7
) -> str:
    """
    Extracts the vulnerable code snippet using a 3-tier fallback:
    1. Raw scanner payload
    2. Local filesystem
    3. GitHub Raw URL fetch
    """
    print(
        f"[Recommender] 1/3 Extracting code snippet for {file_path}:{line_number}...")

    # Tier 1: Check if the scanner already captured the code in raw_data
    if raw_data and isinstance(raw_data, dict):
        if "code" in raw_data and raw_data["code"]:
            return raw_data["code"]
        if "extra" in raw_data and isinstance(raw_data["extra"], dict):
            lines = raw_data["extra"].get("lines")
            if lines and lines != "requires login":
                return lines

    # Tier 2: Check if file exists on local path
    if file_path and os.path.exists(file_path) and os.path.isfile(file_path):
        try:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                all_lines = f.readlines()
            return _slice_lines(all_lines, line_number, context_lines)
        except Exception as e:
            print(f"[Recommender] -> Local disk read failed: {e}")

    # Tier 3: Fetch directly from GitHub Raw with retry
    if repo_url and "github.com" in repo_url and file_path:
        clean_url = repo_url.rstrip("/").removesuffix(".git")
        parts = clean_url.split("github.com/")[-1]
        clean_file_path = file_path.replace("\\", "/").lstrip("/")
        raw_github_url = f"https://raw.githubusercontent.com/{
            parts}/HEAD/{clean_file_path}"

        for attempt in range(2):
            try:
                print(
                    f"[Recommender] -> Fetching from GitHub (Attempt {attempt + 1}): {raw_github_url}")
                req = urllib.request.Request(
                    raw_github_url,
                    headers={"User-Agent": "RepoFlag-Security-Scanner"}
                )
                with urllib.request.urlopen(req, timeout=5) as response:
                    content = response.read().decode("utf-8", errors="ignore")
                    all_lines = content.splitlines(keepends=True)
                    print(
                        "[Recommender] -> Successfully fetched snippet from GitHub!")
                    return _slice_lines(all_lines, line_number, context_lines)
            except Exception as e:
                print(
                    f"[Recommender] -> GitHub fetch attempt {attempt + 1} failed: {e}")
                time.sleep(1)

    return "# Source file not accessible locally; generating fix based on scanner finding description."


def _slice_lines(lines: list[str], target_line: Optional[int], window: int = 7) -> str:
    """Slices a list of file lines around the target line number."""
    if not target_line or target_line <= 0:
        return "".join(lines[:20])

    start = max(0, target_line - window - 1)
    end = min(len(lines), target_line + window)

    snippet_lines = []
    for idx in range(start, end):
        snippet_lines.append(f"{idx + 1}: {lines[idx]}")

    return "".join(snippet_lines)


def generate_code_fix(
    finding_desc: str,
    severity: str,
    file_path: str,
    line_number: Optional[int],
    code_snippet: str
) -> dict:
    """
    Generates a structured remediation patch and unified Git diff using MODEL_NAME
    first, falling back to secondary models if a transient error occurs.
    """
    if not settings.GOOGLE_API_KEY:
        return {
            "explanation": "AI Remediation requires a GOOGLE_API_KEY in the .env file.",
            "vulnerable_code": code_snippet,
            "fixed_code": "",
            "unified_diff": ""
        }

    prompt = f"""You are an elite Principal Application Security Engineer.
Fix the security vulnerability in the provided code snippet.

File: {file_path} (Line: {line_number or 'N/A'})
Severity: {severity}
Scanner Finding: {finding_desc}

Code Context:
{code_snippet}

Respond strictly in this exact format using the XML tags below (do not include line number prefixes like '1: ' inside the code tags):

<explanation>
1-2 sentence explanation of the risk and how the patch secures the code.
</explanation>
<vulnerable_code>
the original vulnerable lines of code
</vulnerable_code>
<fixed_code>
the secure replacement code
</fixed_code>
<unified_diff>
--- a/{file_path}
+++ b/{file_path}
@@ -line,count +line,count @@
-vulnerable line
+secure line
</unified_diff>"""

    models_to_try = [MODEL_NAME]
    for fallback_model in FALLBACK_MODELS:
        if fallback_model not in models_to_try:
            models_to_try.append(fallback_model)

    raw_text = ""
    last_error = ""

    try:
        client = genai.Client(api_key=settings.GOOGLE_API_KEY)

        for model_id in models_to_try:
            try:
                print(f"[Recommender] 2/3 Sending prompt to {model_id}...")
                response = client.models.generate_content(
                    model=model_id,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        temperature=0.1,
                        thinking_config=types.ThinkingConfig(
                            thinking_level="LOW"),
                    ),
                )
                raw_text = response.text or ""
                if raw_text.strip():
                    print(
                        f"[Recommender] 3/3 Received response from {model_id}! Extracting patch...")
                    break
            except Exception as model_err:
                last_error = str(model_err)
                print(f"[Recommender] {model_id} failed ({
                      last_error}). Trying next model...")
                time.sleep(1)

        if not raw_text.strip():
            return {
                "explanation": f"Failed to generate AI fix: {last_error or 'Empty response from model'}",
                "vulnerable_code": code_snippet,
                "fixed_code": "",
                "unified_diff": ""
            }

        def _extract_tag(tag: str, text: str) -> str:
            match = re.search(rf"<{tag}>\s*(.*?)\s*</{tag}>", text, re.DOTALL)
            return match.group(1).strip() if match else ""

        explanation = _extract_tag("explanation", raw_text)
        vulnerable_code = _extract_tag(
            "vulnerable_code", raw_text) or code_snippet
        fixed_code = _extract_tag("fixed_code", raw_text)
        unified_diff = _extract_tag("unified_diff", raw_text)

        if not explanation and not fixed_code:
            explanation = raw_text.strip()

        return {
            "explanation": explanation,
            "vulnerable_code": vulnerable_code,
            "fixed_code": fixed_code,
            "unified_diff": unified_diff
        }

    except Exception as e:
        print(f"[Recommender] ERROR: {str(e)}")
        return {
            "explanation": f"Failed to generate AI fix: {str(e)}",
            "vulnerable_code": code_snippet,
            "fixed_code": "",
            "unified_diff": ""
        }
