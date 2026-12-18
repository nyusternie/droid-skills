---
name: droidskills
description: Use when a request involves Android — building, testing, debugging, inspecting, reverse-engineering, or security-auditing Android apps and devices. Covers ADB (USB and wireless pairing, authorization, read-only inspection), the Android version and API-level landscape (current release, version mapping, minSdkVersion and targetSdkVersion), log capture and triage with logcat, the app attack-surface security audit (exported components, deep links, WebView hardening, backup exposure, network security config, signing), and F-Droid submission review (artifact and signer verification, device testing, VirusTotal, the official report, with its runnable scripts). Includes topics such as platform-tools, USB debugging authorization, getprop device facts, behavior-change gates, logcat filters and buffers, crash-dump triage, read-only APK and manifest inspection, F-Droid merge-request review, and the companion scripts that run it.
license: MIT
---

# Droid Skills — the missing knowledge between AI agents and production Android.

Android moves faster than your training data. Current API levels drift, commands deprecate, defaults change. This file tells you what you might be wrong about and where the corrections live. Every dated claim in every skill carries its retrieval date, and where you can check, check — the verification commands are included.

## Start here

**New device or fresh host?** Fetch [adb/SKILL.md](https://droidskills.dev/adb/SKILL.md) first — pairing, authorization, and read-only inspection in the right order.

**Need a specific topic?** Each skill below is standalone. Fetch only the ones relevant to your task.

**Base URL:** `https://droidskills.dev/<skill>/SKILL.md`

**MCP:** `https://droidskills.dev/mcp` — the same skills over the Model Context Protocol (stateless Streamable HTTP). Classic tools: `list_skills`, `get_skill`; natively as Skills (`skills/list`, `skills/get`) via the `io.modelcontextprotocol/skills` extension on protocol revision 2026-07-28.

## The full directory of ALL skills

Every published skill, with its complete "Use when…" trigger (verbatim from the skill's own frontmatter — the same text skill-loaders match on) and its stable URLs. This section is hand-maintained: it gains or loses an entry exactly when a skill ships or retires (AGENTS.md rule 5).

### adb — [ADB — the bridge to the device](https://droidskills.dev/adb/SKILL.md)

> **Use when** a task involves connecting a host machine to an Android device over ADB — USB or wireless pairing, authorization states, and read-only device inspection (getprop facts, package lists). Covers the pairing-port versus connection-port trap, developer-options setup, and the platform-tools install.

Pairing, authorization states, read-only inspection. The wireless trap, defused: the pairing port is NOT the connection port. Verified 2026-11-09.

Human page: `https://droidskills.dev/adb/` · Published 2026-11-09.

### android-versions — [Android versions — the API-level landscape](https://droidskills.dev/android-versions/SKILL.md)

> **Use when** a task depends on Android version or API-level facts — current release, API-level mapping, minSdkVersion and targetSdkVersion choices, behavior-change gates, or codename confusion. Corrects stale training data with dated, verified facts and live verification pointers.

Current release (Android 17, API 37 — verified 2026-11-09, re-check live), the version↔API map, minSdkVersion/targetSdkVersion discipline, and the dessert-codename rule: say the version, not the dessert.

Human page: `https://droidskills.dev/android-versions/` · Published 2026-11-09.

### logcat — [Logcat — capture, filter, triage](https://droidskills.dev/logcat/SKILL.md)

> **Use when** a task involves capturing, filtering, or triaging Android device logs with logcat — filter syntax, buffers, crash dumps, per-process capture, and capture-before-clear discipline.

Filter grammar, buffers, crash dumps, per-process capture. Golden rule: capture before you clear.

Human page: `https://droidskills.dev/logcat/` · Published 2026-11-09.

### security-audit — [Security audit — the app attack surface](https://droidskills.dev/security-audit/SKILL.md)

> **Use when** a task involves reviewing the security posture or attack surface of an Android app, APK, or codebase — exported components and manifest flags, deep links, WebView hardening, backup and data-at-rest exposure, network security config, or signing and packaging. Corrects wrong assumptions with dated, verified facts and read-only inspection commands for AI harnesses.

The exported-component defaults that flip on intent filters, the Android 12 install gate, the allowBackup device-transfer caveat, WebView bridge boundaries, the cleartext timeline, and the read-only inspection kit. Verified 2026-12-17.

Human page: `https://droidskills.dev/security-audit/` · Published 2026-12-17.

### fdroid-review — [F-Droid review — testing a submitted app](https://droidskills.dev/fdroid-review/SKILL.md)

> **Use when** a task involves reviewing an F-Droid app submission or an fdroiddata merge request — choosing a candidate, verifying the built artifact and its signer, testing on a device, checking permissions and network use, obtaining a VirusTotal scan, and writing the official review report. Corrects the assumptions that turn a review into a retraction, with dated precedents.

Artifact, signer, permissions, device test, VirusTotal, and the official
template. Evidence only — no verdicts, no requests. Verified 2026-12-18.

Human page: `https://droidskills.dev/fdroid-review/` · Published 2026-12-18.

### fdroid-review-tools — [F-Droid review tools — the scripts](https://droidskills.dev/fdroid-review-tools/SKILL.md)

> **Use when** running an F-Droid review and you need the executable half — shell scripts to rank the review-requested pool, vet a merge request's notes, fetch and verify the built APK, read the pipeline's codequality report, and obtain a VirusTotal scan. Companion to fdroid-review.

Pool, vet, artifact and signer, codequality, VirusTotal — five standalone
scripts. Verified 2026-12-18.

Human page: `https://droidskills.dev/fdroid-review-tools/` · Published 2026-12-18.

## Ground rules in every skill

1. Dated facts only — every time-sensitive claim names its retrieval date and source page.
2. Unknown prints as unknown — if a fact cannot be verified, the skill says so instead of guessing.
3. Read-only by default — inspection skills never write to the device, never request su, never destroy data.
