#!/usr/bin/env python3
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SEMVER = re.compile(r"^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$")


def replace_once(text: str, pattern: str, replacement: str, *, label: str, flags: int = 0) -> str:
    updated, count = re.subn(pattern, replacement, text, flags=flags)
    if count != 1:
        raise SystemExit(f"could not update {label}: expected exactly one match, got {count}")
    return updated


def render_json(value: dict) -> str:
    return json.dumps(value, indent=2, ensure_ascii=False) + "\n"


def set_version(version: str) -> list[Path]:
    if not SEMVER.fullmatch(version):
        raise SystemExit("version must be plain semver x.y.z")

    updates = {ROOT / "VERSION": version + "\n"}

    package_path = ROOT / "package.json"
    package = json.loads(package_path.read_text(encoding="utf-8"))
    package["version"] = version
    updates[package_path] = render_json(package)

    package_lock_path = ROOT / "package-lock.json"
    package_lock = json.loads(package_lock_path.read_text(encoding="utf-8"))
    package_lock["version"] = version
    root_package = package_lock["packages"][""]
    root_package["version"] = version
    updates[package_lock_path] = render_json(package_lock)

    pyproject_path = ROOT / "pyproject.toml"
    pyproject = pyproject_path.read_text(encoding="utf-8")
    pyproject = replace_once(
        pyproject,
        r'(?m)^version = "[^"]+"$',
        f'version = "{version}"',
        label="pyproject.toml project version",
    )
    updates[pyproject_path] = pyproject

    uv_lock_path = ROOT / "uv.lock"
    uv_lock = uv_lock_path.read_text(encoding="utf-8")
    project_block = re.compile(
        r'(\[\[package\]\]\nname = "social-post-tools"\nversion = ")[^"]+("\n)',
        re.M,
    )
    updates[uv_lock_path] = replace_once(uv_lock, project_block.pattern, rf'\g<1>{version}\2', label="uv.lock project version", flags=project_block.flags)

    readme_path = ROOT / "README.md"
    readme = readme_path.read_text(encoding="utf-8")
    readme = replace_once(
        readme,
        r'version-v\d+\.\d+\.\d+-',
        f'version-v{version}-',
        label="README version badge",
    )
    updates[readme_path] = readme
    for path, content in updates.items():
        path.write_text(content, encoding="utf-8")
    return list(updates)


def main() -> None:
    parser = argparse.ArgumentParser(description="Synchronize Social Post Tools release version metadata")
    parser.add_argument("version", help="plain semantic version, for example 4.5.0")
    args = parser.parse_args()
    touched = set_version(args.version)
    print(f"release version set to {args.version}")
    for path in touched:
        print(path.relative_to(ROOT))
    print("next: add the CHANGELOG entry, then run `mise run check`")


if __name__ == "__main__":
    main()
