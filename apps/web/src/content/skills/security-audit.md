---
name: security-audit
description: Use when a task involves reviewing the security posture or attack surface of an Android app, APK, or codebase — exported components and manifest flags, deep links, WebView hardening, backup and data-at-rest exposure, network security config, or signing and packaging. Corrects wrong assumptions with dated, verified facts and read-only inspection commands for AI harnesses.
summary: Review an Android app's attack surface read-only — exported components, WebViews, backup rules, network config, and signing.
title: Security audit — the app attack surface
published: 2026-12-17
order: 4
---

# Security audit — the app attack surface

An Android app's real attack surface is what it exposes: components reachable from other apps, links it claims, web content it renders, data it stores and backs up, traffic it sends, and the package it ships. This skill maps that surface **read-only** — manifest and APK inspection, no device writes, no data destruction, no probing of other apps' data.

## What you might be wrong about

1. **"No `android:exported` means not exported."** Wrong — the defaults flip on intent filters: an activity, service, or receiver **with at least one intent filter defaults to exported**; without filters the default is `false` (verified from developer.android.com/guide/topics/manifest/activity-element, service-element, and receiver-element, retrieved 2026-12-17). And since Android 12, a filtered component without an explicit `android:exported` doesn't just warn — **the app cannot be installed** (verified from developer.android.com/guide/components/intents-filters, retrieved 2026-12-17).
2. **"`allowBackup` set to false stops backup."** It disables cloud-based backup and restore but **not device-to-device transfers** (verified from developer.android.com/guide/topics/data/autobackup, retrieved 2026-12-17).
3. **"A custom scheme is an app link."** Only `http`/`https` URLs with `android:autoVerify` get system-verified domain ownership (Android 6.0 / API 23+); custom schemes are unverified claimants (verified from developer.android.com/training/app-links/verify-android-applinks, retrieved 2026-12-17).
4. **"Cleartext is blocked by default."** Only since Android 9 (API 28). Up to Android 8.1 cleartext was enabled by default, and apps can still opt back in (verified from developer.android.com/privacy-and-security/security-config, retrieved 2026-12-17).
5. **"JavaScript bridges only expose annotated methods."** Only when targeting API 17+ — at API 16 and below **every public method** of an injected object is reachable from JavaScript (verified from developer.android.com/reference/android/webkit/WebView, retrieved 2026-12-17).
6. **"The WebView file-access default is X."** Unknown — the current reference pages do not state a stable default for `setAllowFileAccess`, and it has changed across releases. Do not assume it; check the effective value at runtime with `WebSettings.getAllowFileAccess()` (reference pages reviewed 2026-12-17).

## Map the manifest (read-only)

Print the manifest from an APK without installing anything:

```
apkanalyzer manifest print app.apk
```

(verified from developer.android.com/tools/apkanalyzer, retrieved 2026-12-17). Then triage:

- **Exported components.** Per-element defaults: activity, service, and receiver — `false` without intent filters, **`true` with any filter**; provider — `false` on devices running API 17+ (verified from the manifest element pages, retrieved 2026-12-17). Every filtered component must carry an explicit `android:exported` (the Android 12 install gate, above). An exported component without an `android:permission` guard is the finding to flag — permissions, not the exported flag alone, limit exposure (verified from the activity-element page).
- **Packaging flags.** `android:debuggable` defaults to `false` — flag any build where it is `true` (verified from developer.android.com/guide/topics/manifest/application-element, retrieved 2026-12-17).
- **Backup.** `android:allowBackup` defaults to `true` and by default the system backs up almost all app data; the `android:dataExtractionRules` XML attribute scopes what leaves the device (verified from developer.android.com/guide/topics/data/autobackup, retrieved 2026-12-17).

## Deep links and PendingIntents

- App links: put `android:autoVerify="true"` on the filter; the system verifies the claimed hosts at install time (API 23+, verified from the app-links training page, retrieved 2026-12-17). Treat unverified custom schemes as attacker-claimable routes into exported components.
- PendingIntents: targeting Android 12 (S) requires **explicit mutability** — `FLAG_IMMUTABLE` or `FLAG_MUTABLE` — and `FLAG_IMMUTABLE` is strongly recommended (verified from developer.android.com/reference/android/app/PendingIntent, retrieved 2026-12-17).

## WebView hardening

- `addJavascriptInterface` injects the object into **all frames, including iframes**; targeting API 17+ exposes only public methods annotated `@JavascriptInterface` (verified from the WebView reference, retrieved 2026-12-17).
- `setAllowFileAccessFromFileURLs` and `setAllowUniversalAccessFromFileURLs` are deprecated since API 30 — "this setting is not secure"; load local content via `androidx.webkit.WebViewAssetLoader` instead (verified from developer.android.com/reference/android/webkit/WebSettings, retrieved 2026-12-17).
- Verify the file-access default at runtime (see correction 6) — never assume it.

## Data at rest

- `MODE_PRIVATE` is the default file-creation mode — files readable only by the calling app; the world-readable modes were deprecated in API 17 as "very dangerous" (verified from developer.android.com/reference/android/content/Context, retrieved 2026-12-17). Flag any surviving use.
- Secrets belong in the Android Keystore: key material is non-exportable and keys can require user authentication for use (verified from developer.android.com/training/articles/keystore, retrieved 2026-12-17).

## Network

- Cleartext timeline: enabled by default through Android 8.1; **disabled by default from Android 9 (API 28)**; the network security config file is the opt-in/opt-out mechanism (verified from developer.android.com/privacy-and-security/security-config, retrieved 2026-12-17).

## Signing and packaging

```
apksigner verify --print-certs app.apk
```

prints the APK's signing certificates (verified from developer.android.com/tools/apksigner, retrieved 2026-12-17). Behavior gates ride `targetSdkVersion` — see the version landscape at https://droidskills.dev/android-versions/SKILL.md.

## On-device inspection (read-only)

`dumpsys` runs on the device over ADB and reports on system services (verified from developer.android.com/tools/dumpsys, retrieved 2026-12-17) — `adb shell dumpsys package <pkg>` shows the resolved component set without touching app data. Pair with the bridge and log skills:

- https://droidskills.dev/adb/SKILL.md — pairing, authorization, read-only device inspection
- https://droidskills.dev/logcat/SKILL.md — capture before you clear

Never `pm clear`, never `pm uninstall`, never write to the device or destroy data — inspection only.

## Ground rules

Dated facts only — every time-sensitive claim names its retrieval date and source page. Unknown prints as unknown. Read-only by default.
