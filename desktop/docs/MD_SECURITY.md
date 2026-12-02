# MD_SECURITY — Openbentt Security Test & Hardening Plan

**Scope:** Desktop hybrid (Gecko + in-process Rust).  
**Not in scope yet:** hosted multi-tenant cloud (when added, extend § Network).  
**Updated:** 2026-12-02  

> Not a pentest report. Engineering checklist before wider distribution.

---

## 1. Threat model (short)

| Asset | Threat | Mitigation |
|-------|--------|------------|
| Library DB + attachments | Malware reading dataDir | OS perms; no world-writable profile |
| Connector port | LAN attacker forging saves | Bind 127.0.0.1; shared secret/token |
| Native `.so` | Trojan library on `LD_LIBRARY_PATH` | Load only from app dir; verify path |
| Translators (JS) | Malicious translator code | Keep updater/source trust; review third-party translators |
| Sync credentials | Phishing / cleartext logs | No secrets in logs; OS keychain where applicable |
| Cite/style XML | Parser bombs | Size limits; hardened parsers in Rust |

---

## 2. Native code (`openbentt-native`)

| ID | Control / test | Pass |
|----|----------------|------|
| SEC-N1 | `dlopen`/ctypes path is `$APPDIR/libopenbentt_native.so` only | ☐ |
| SEC-N2 | Reject `ob_sha256_file` paths outside dataDir (W2) | ☐ |
| SEC-N3 | No `system()` / shell from Rust | ☐ |
| SEC-N4 | Release build stripped; no debug asserts with secrets | ☐ |
| SEC-N5 | `LD_LIBRARY_PATH` set to app dir first, not user cwd alone | ☐ |
| SEC-N6 | Fuzz/hash API with huge paths / NUL bytes (no crash) | ☐ |

---

## 3. Connector / local HTTP

| ID | Control / test | Pass |
|----|----------------|------|
| SEC-C1 | Server listens on 127.0.0.1 only (not 0.0.0.0) | ☐ |
| SEC-C2 | Requests without valid token rejected | ☐ |
| SEC-C3 | CSRF-ish: Origin checks if applicable | ☐ |
| SEC-C4 | Large body limit — no unbounded upload to memory | ☐ |
| SEC-C5 | Connector cannot read arbitrary filesystem paths | ☐ |

---

## 4. Sync / network

| ID | Control / test | Pass |
|----|----------------|------|
| SEC-S1 | TLS for remote sync (no cleartext passwords) | ☐ |
| SEC-S2 | API tokens not written to world-readable logs | ☐ |
| SEC-S3 | User-facing URLs don’t phish as “Zotero official” | ☐ |
| SEC-S4 | Update XML host is yours (`updates.openbentt.app`); signed updates when enabled | ☐ |
| SEC-S5 | Proxy settings don’t leak credentials to debug output | ☐ |

---

## 5. UI / content security

| ID | Control / test | Pass |
|----|----------------|------|
| SEC-U1 | Item fields rendered escaped (XSS in notes/title) | ☐ |
| SEC-U2 | `userChrome.css` cannot disable security prefs | ☐ |
| SEC-U3 | About/Help links use https | ☐ |
| SEC-U4 | No remote HTML chrome loaded for privileged UI | ☐ |

---

## 6. Supply chain

| ID | Control / test | Pass |
|----|----------------|------|
| SEC-P1 | `cargo audit` / `cargo deny` on workspace (W6) | ☐ |
| SEC-P2 | Lockfile committed for reproducible builds | ☐ |
| SEC-P3 | Translators from trusted channel only | ☐ |
| SEC-P4 | Third-party licenses inventoried (`MD_LICENSES.md`) | ☐ |

---

## 7. Privacy

| ID | Control / test | Pass |
|----|----------------|------|
| SEC-PR1 | Telemetry off or documented + opt-in | ☐ |
| SEC-PR2 | Crash reports don’t upload library content by default | ☐ |
| SEC-PR3 | dataDir path not published in public issues with secrets | ☐ |

---

## 8. AGPL / trademark compliance (legal-security)

| ID | Control / test | Pass |
|----|----------------|------|
| SEC-L1 | LICENSE + NOTICE shipped with binaries | ☐ |
| SEC-L2 | No AGPL notice stripping in release artifacts | ☐ |
| SEC-L3 | Source offer matches tag | ☐ |
| SEC-L4 | Product branding ≠ Zotero trademark | ☐ |

---

## 9. Incident / rollback

1. Kill app; quarantine dataDir copy  
2. Revert to last tagged release + known-good `omni.ja`  
3. Rotate sync tokens if exposure suspected  
4. File issue with severity (crash / data loss / RCE)

---

## Sign-off

```
Date:
Build/tag:
Reviewer:
SEC-N / SEC-C / SEC-S / SEC-U / SEC-P / SEC-L:
Ship? YES/NO
```
