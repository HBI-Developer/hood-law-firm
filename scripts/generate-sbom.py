#!/usr/bin/env python3
"""Generate a CycloneDX 1.6 SBOM from pnpm-lock.yaml + installed metadata.

Stdlib-only so it runs in CI without extra tooling (supply-chain audit F-07).
Usage: python3 scripts/generate-sbom.py [output=sbom.cdx.json]
"""
import hashlib
import json
import re
import sys
import uuid
from pathlib import Path

ROOT = Path.cwd()
raw_out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("sbom.cdx.json")
OUT = (raw_out if raw_out.is_absolute() else ROOT / raw_out).resolve()
if not OUT.is_relative_to(ROOT):
    sys.exit(f"refusing to write SBOM outside {ROOT}: {OUT}")

lock_text = (ROOT / "pnpm-lock.yaml").read_text()

# Package key line followed immediately by its resolution line (packages
# sections of both lockfile documents; snapshots have no resolution line).
# Parsed line by line: the equivalent multiline regex backtracked
# super-linearly over the whole lockfile (Sonar python:S8786).
KEY_RE = re.compile(r"^  (?:'([^'\n]+)'|([^:\n]+?)):\s*$")
RESOLUTION_RE = re.compile(r"^\s+resolution: \{integrity: ([^}]+)\}")


def lock_entries(text):
    lines = text.splitlines()
    for index, line in enumerate(lines[:-1]):
        key_match = KEY_RE.match(line)
        if not key_match:
            continue
        resolution_match = RESOLUTION_RE.match(lines[index + 1])
        if resolution_match:
            yield (key_match.group(1) or key_match.group(2)), resolution_match.group(1)


def split_nv(key: str):
    base = key.lstrip("/").split("(")[0]
    at = base.rfind("@")
    return (base[:at], base[at + 1 :]) if at > 0 else (base, "")


# licenses from installed tree (best effort; lockfile is the source of truth
# for name/version/integrity)
licenses = {}
pnpm_dir = ROOT / "node_modules/.pnpm"
if pnpm_dir.is_dir():
    for pj in pnpm_dir.glob("*/node_modules/*/package.json"):
        try:
            meta = json.loads(pj.read_text(errors="replace"))
        except Exception:
            continue
        licences = meta.get("license")
        if licences:
            licenses[f"{meta.get('name')}@{meta.get('version')}"] = licences
    for pj in pnpm_dir.glob("*/node_modules/@*/package.json"):
        continue  # scoped dirs hold subdirs; handled below
    for pj in pnpm_dir.glob("*/node_modules/@*/**/package.json"):
        try:
            meta = json.loads(pj.read_text(errors="replace"))
        except Exception:
            continue
        licences = meta.get("license")
        if licences:
            licenses[f"{meta.get('name')}@{meta.get('version')}"] = licences


def lic_entries(value):
    if isinstance(value, str):
        return [{"license": {"id": value}}] if len(value) < 40 else [{"license": {"name": value}}]
    if isinstance(value, dict):
        return [{"license": {"id": value.get("type", "unknown")}}]
    if isinstance(value, list):
        out = []
        for item in value:
            if isinstance(item, dict):
                out.append({"license": {"id": item.get("type", "unknown")}})
            else:
                out.append({"license": {"id": str(item)}})
        return out
    return []


components = []
seen = set()
for key, integrity in lock_entries(lock_text):
    name, version = split_nv(key)
    if (name, version) in seen or not version:
        continue
    seen.add((name, version))
    algo, _, digest = integrity.strip().partition("-")
    comp = {
        "bom-ref": f"pkg:npm/{name}@{version}",
        "type": "library",
        "name": name,
        "version": version,
        "purl": f"pkg:npm/{name}@{version}",
    }
    lic = licenses.get(f"{name}@{version}")
    if lic:
        comp["licenses"] = lic_entries(lic)
    if digest:
        comp["hashes"] = [
            {"alg": "SHA-512" if algo == "sha512" else algo.upper(), "content": digest}
        ]
    components.append(comp)

components.sort(key=lambda c: c["bom-ref"])
lock_hash = hashlib.sha256((ROOT / "pnpm-lock.yaml").read_bytes()).hexdigest()
sbom = {
    "bomFormat": "CycloneDX",
    "specVersion": "1.6",
    "serialNumber": "urn:uuid:"
    + str(uuid.uuid5(uuid.NAMESPACE_URL, "hood-law-firm-sbom-" + lock_hash)),
    "version": 1,
    "metadata": {
        "tools": [
            {"vendor": "hood-law-firm", "name": "generate-sbom.py", "version": "1"}
        ],
        "component": {
            "type": "application",
            "name": "hood-bin-adel-law-firm",
            "bom-ref": "root",
        },
    },
    "components": components,
}
OUT.write_text(json.dumps(sbom, indent=2))
print(f"wrote {OUT} ({len(components)} components)")
