---
name: fdroid-review
description: Use when a task involves reviewing an F-Droid app submission or an fdroiddata merge request — choosing a candidate, verifying the built artifact and its signer, testing on a device, checking permissions and network use, obtaining a VirusTotal scan, and writing the official review report. Corrects the assumptions that turn a review into a retraction, with dated precedents.
summary: Review an F-Droid app submission end to end — artifact, signer, permissions, network, device test, VirusTotal, and the official report template.
title: F-Droid review — testing a submitted app
published: 2026-12-18
updated: 2026-12-27
order: 5
---

# F-Droid review — testing a submitted app

An F-Droid review is evidence for the maintainer, not a verdict. The
reviewer installs the exact binary the merge request built, exercises the
described features, reads the permissions and the network use, scans the
file, and answers the official template row by row. The maintainer decides
labels and merges. Everything below is in service of that division of
labour.

## What you might be wrong about

1. **"A green pipeline means the MR will be accepted."** No. The pipeline
   gates the build; the merge-request template gates acceptance. A new-app
   MR with all nine jobs green was closed with "Merge Request template is
   not followed" (2026-11-21, fdroiddata MR 58356). Read the template
   before writing anything.
2. **"`INFO: Ignoring gzip file archive at <path>` means fdroidserver skips
   it by itself."** That line is the scanignore match being logged. Remove
   the entry and it becomes `ERROR: Found gzip file archive at <path>` —
   reproduced 2026-11-23: 0 `ERROR:` lines with the entries, 2 without.
3. **"`undetected` on VirusTotal means clean."** It means no verdict. Quote
   the counters verbatim — `malicious=0 suspicious=0 harmless=0
   undetected=N timeout=N` — and say "N detections of M engines". The
   `undetected` engines returned no verdict, not an explicit `harmless`.
4. **"The APK in the pipeline is the one to test."** There can be several.
   `tmp/binaries/*.binary.apk` is the reference build. When the recipe has
   no `AllowedAPKSigningKeys`, the F-Droid-signed build lands in
   `tmp/signed/*.signed.apk` — test the reference binary and compare its
   signer with the recipe (2026-12-03, P15).
5. **"One artifact, one APK."** ABI splits are common. Match the device's
   `ro.product.cpu.abilist` against each APK's `native-code` before
   installing (2026-12-03, P17: three signed APKs, one per ABI).
6. **"`uiautomator` bounds are tap targets."** For canvas and WebView apps
   the accessibility bounds collapse or lie — nodes reported at
   `[136,77][136,77]`, taps at the listed coordinates do nothing. Drive
   with keyboard events (DPAD/ENTER) and read the app's own key bindings
   from the upstream source at the recipe's commit (2026-12-09, P20).
7. **"If I cannot reproduce it, it is a bug."** Not until a person confirms
   it. Hand the flow to the owner, then verify the output yourself
   (2026-12-10, P21: an injected swipe lost the stroke, a hand-drawn one
   saved — 14,973 of 76,800 sampled pixels changed).
8. **"The export is missing."** System document pickers can expose no
   file-name field and no Save button to accessibility. Ask the owner to
   save, then pull the file and read its bytes (2026-12-10, P22: the owner
   wrote both the CSV and the JSON in one minute).
9. **"`TetheredNet` applies to a self-hosted server."** It does not — a
   user-configured endpoint is not, by itself, a finding (2026-11-22,
   maintainer note 4294629299, after a retraction).
10. **"No `INTERNET` permission still needs a capture."** Without the
    permission the app cannot open a connection; say so and skip the
    capture. With it, start PCAPdroid before the first launch — `ss`
    samples and `strings` on the binary are not a network check.

## Pick a candidate

- Pool: merge requests labelled `review-requested`, fewest notes first.
- "No outside review" means no non-maintainer comment: check the authors'
  project membership, not the note count alone.
- Prefer apps you can exercise offline: no server sign-in on first launch,
  no companion hardware, no external account. A green pipeline is not a
  candidate filter — the device test is. A candidate that demands a server
  account on its welcome screen cannot be reviewed for offline behaviour.

## The artifact

- Fetch the exact binary from the MR's `fdroid build` job (pipeline
  artifacts, `tmp/binaries/`, else `tmp/signed/`).
- `sha256sum` it; `apksigner verify --print-certs` and compare the SHA-256
  with the recipe's `AllowedAPKSigningKeys`.
- Record: package, versionName and versionCode, minSdk, targetSdk, size,
  locale count, `native-code`.

The five steps above are runnable as shell scripts — see the companion skill
https://droidskills.dev/fdroid-review-tools/SKILL.md.

## Static pass

`aapt2 dump badging` (or `apkanalyzer`) for permissions and features. Flag
`INTERNET`, `QUERY_ALL_PACKAGES`, `REQUEST_INSTALL_PACKAGES`, storage,
`MANAGE_MEDIA`, `SYSTEM_ALERT_WINDOW` — quote what the manifest declares,
never a memory of what an app "usually" asks. Read the MR's Reports tab
(the codequality artifact): every warning is fixed or explicitly deferred
with a reason.

## Device test

- Install the reference binary. Grant or deny runtime permissions
  deliberately — the Permissions row asks whether the app works without
  them.
- Exercise every function the description promises. Where an output leaves
  the app (a file, an export, a saved image), pull it and read the bytes:
  the saved artifact is the evidence, not the screen.
- Long presses: `input motionevent DOWN/UP`, not `input swipe` with
  identical coordinates. Canvas and WebView apps: keyboard events, or
  screenshots hashed between steps.
- Crash sweep: `logcat -d`, filter `FATAL EXCEPTION` and `ANR in` by
  package — one unrelated app's crash in the same buffer is not this app's.
- Network (only when `INTERNET` is declared): PCAPdroid started before the
  first launch, capture filtered by the app; "No matches" is reported as
  zero connections, not as a failure.

## VirusTotal

Look up the sha256. On 404, upload the sample and poll the analysis. Quote
the counters verbatim. An "unknown to VirusTotal" row is acceptable only
when there is no sample (hash-only input).

## The report

Use the official tester template verbatim — Basic Function, Policy
Compliance, Permissions, Network Connections, Language Support, Security
Scan — and answer every row. Evidence only: file paths, hashes, screen
text, capture rows, note numbers. Never a policy verdict, never a label,
never meta-commentary about the reviewer. Close with the tested binary's
sha256, its signer, the version, the device, and what was not exercised.
Every negative or limiting line is cleared with the owner before posting
(see below).

## Negative statements need the owner's word

A negative statement — a bug, a defect, a broken feature, an absence, or a
"not exercised" line that reads as "the app does not have this" — is never
posted until the owner has reviewed that exact wording and approved it.
Present the sentence(s) in chat first, with the evidence, and wait for an
explicit yes. This is a standing owner order (2026-12-27), and it is not
about tone: a public note is permanent, and a wrong negative costs the
author more than a missing positive.

Born from a note that closed with "no download action was found or
triggered". The control existed in the talk detail's bottom action row, the
download completed (a 19.7 MB audio file, valid MP3, `Play offline` worked),
and the posted note had to be corrected in place. The same session produced
the companion rule: a control missing from the accessibility dump is not
absent — check the upstream source before writing it as a limitation.

## When you cannot drive it

Hand the step to the owner: numbered single actions, the highest-value step
first, and what to report back. Verify the result yourself — the file
bytes, the QR decode, the saved image — and record both the observation
and the resolution. A review note never contains a request: it discusses
the app and nothing else.

## Sources (plain text, dated)

- f-droid.org/docs/Inclusion_Policy — read 2026-12-18.
- f-droid.org/docs/Submitting_to_F-Droid_Quick_Start_Guide — read 2026-12-18.
- gitlab.com/fdroid/wiki/-/wikis/Tips-for-fdroiddata-contributors/Reviewing-new-apps — read 2026-12-18.
- gitlab.com/fdroid/fdroiddata/-/blob/master/.gitlab/merge_request_templates/Default.md — read 2026-12-18.
- The dated precedents above are the reviewer's own rounds, 2026-11-21 to
  2026-12-10; each names its public note or MR number so it can be checked.
