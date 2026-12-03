#!/usr/bin/env python3
"""Fail closed on obvious private files and credentials in published content.
No matching text or paths are logged. This is not a complete privacy audit.
"""
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PATTERNS = [
    rb"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b",
    rb"\bgh[pousr]_[A-Za-z0-9_]{30,}\b",
    rb"\bgithub_pat_[A-Za-z0-9_]{40,}\b",
    rb"\bxox[baprs]-[A-Za-z0-9-]{24,}\b",
    rb"\bsk-(?:proj-|ant-)?[A-Za-z0-9_-]{30,}\b",
    rb"\b[0-9]{8,12}:[A-Za-z0-9_-]{35}\b",
    rb"hooks\.slack\.com/services/[A-Za-z0-9]+/[A-Za-z0-9]+/[A-Za-z0-9]+",
    rb"discord(?:app)?\.com/api/webhooks/[0-9]+/[A-Za-z0-9_-]+",
    rb"-----BEGIN (?:RSA |OPENSSH |EC |DSA )?PRIVATE KEY-----",
]
PRIVATE_NAMES = {".env", ".netrc", "credentials.json", "secrets.json",
                 "service-account.json", "id_rsa", "id_ed25519",
                 "sentinel_state.json", "guardian_ledger.jsonl"}
PRIVATE_SUFFIXES = {".pem", ".key", ".p8", ".p12", ".pfx", ".db", ".sqlite",
                    ".sqlite3", ".pyc", ".csv", ".jsonl", ".zip", ".tar", ".gz"}


def main():
    raw = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT)
    paths = [Path(x.decode("utf-8")) for x in raw.split(b"\0") if x]
    findings = 0
    pdfs = 0
    counts = {"private_path": 0, "unreadable_file": 0, "pdf_extraction_failed": 0, "credential_pattern": 0}
    for rel in paths:
        file = ROOT / rel
        parts = [p.casefold() for p in rel.parts]
        if (file.is_symlink() or parts[-1] in PRIVATE_NAMES
                or any(p.startswith(".env.") for p in parts)
                or rel.suffix.lower() in PRIVATE_SUFFIXES
                or any(p in {"secrets", "credentials", "backups", "__pycache__"} for p in parts)):
            findings += 1
            counts["private_path"] += 1
            continue
        if not file.is_file():
            findings += 1
            counts["unreadable_file"] += 1
            continue
        data = file.read_bytes()
        if rel.suffix.lower() == ".pdf":
            pdfs += 1
            try:
                extracted = subprocess.run(["pdftotext", str(file), "-"], capture_output=True, check=True, timeout=30)
                data += extracted.stdout
            except (OSError, subprocess.SubprocessError):
                findings += 1
                counts["pdf_extraction_failed"] += 1
                continue
        if any(re.search(pattern, data) for pattern in PATTERNS):
            findings += 1
            counts["credential_pattern"] += 1
    print(f"Checked {len(paths)} tracked files, including {pdfs} PDF text extractions.")
    print(f"Potential private-file/credential findings or unreadable files: {findings}")
    print(f"Finding categories (counts only): {counts}")
    print("Limit: no guarantee about personal data, image pixels, metadata or Git history.")
    return int(findings != 0)


if __name__ == "__main__":
    raise SystemExit(main())
