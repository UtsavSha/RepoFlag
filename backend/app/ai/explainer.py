import time
from google import genai
from google.genai import types
from app.core.config import settings


def generate_finding_explanation(finding_desc: str, severity: str, filepath: str) -> str:
    if not settings.GOOGLE_API_KEY:
        return "AI Explanation requires GOOGLE_API_KEY in .env."

    prompt = (
        f"Explain this security vulnerability clearly for a developer.\n"
        f"File: {filepath}\n"
        f"Severity: {severity}\n"
        f"Finding: {finding_desc}\n\n"
        f"Provide: 1) What the risk is, 2) How an attacker could exploit it, 3) How to fix it."
    )

    models_to_try = ["gemini-4-hydrogen",
                     "gemini-3.5-flash-lite"]
    last_error = ""
    client = genai.Client(api_key=settings.GOOGLE_API_KEY)

    for model_id in models_to_try:
        try:
            response = client.models.generate_content(
                model=model_id,
                contents=prompt,
                config=types.GenerateContentConfig(temperature=0.2),
            )
            if response.text:
                return response.text.strip()
        except Exception as e:
            last_error = str(e)
            time.sleep(1)

    return f"AI Generation failed after fallback attempts: {last_error}"
