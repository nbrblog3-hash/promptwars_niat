# MosaicZero: Post-Redaction Privacy Verification Studio

> **PromptWars × NIAT Pune 2026 — Engineering Blueprint & Multi-Page Spatial Workstation**  
> *"Redact the PII. Break the re-identification mosaic. Prove zero bytes ever left your browser."*

---

## 📌 1. Executive Overview & Core Thesis

**MosaicZero** is an authentic, human-crafted **Spatial UI Multi-Page Security Workstation** designed to shatter the **Post-Redaction Illusion**.

Conventional sanitization tools—from enterprise frameworks (Microsoft Presidio, Google Cloud SDP) to lightweight JavaScript regex scrubbers—treat privacy as a binary checklist of direct identifiers. Empirical privacy research demonstrates that this leaves datasets exposed to four critical failure modes:
1. **Mosaic Re-Identification**: Stripping direct identifiers still leaves unstructured prose and CSVs vulnerable when surviving quasi-identifiers (PIN code, exact DOB, gender, age) combine to single out individuals (up to 63%–87% via ZIP + DOB + Gender alone).
2. **Composite & Structural Leaks**: Basic regexes miss a 10-character Indian PAN embedded inside positions 3–12 of a 15-character GSTIN (`27BKGPS4821M1Z5`), while naive partial masking (e.g., `BKGP****1M`) leaks entity type (4th char) and surname initial (5th char).
3. **High False-Positive Destruction**: Luhn mod-10 alone passes 1 in 10 random 16-digit strings (such as Order IDs and IMEIs), and naive 12-digit regexes destroy invoice IDs.
4. **Unverifiable "100% Client-Side" Claims**: Browser tools ask users to trust marketing copy instead of proving at the browser-kernel level that zero bytes can leave the device.

MosaicZero implements **Three-Layer Verifiable Privacy** across a clean **Multi-Page Application (MPA)** architecture:
- **Layer 1 (Forensic Precision & Structural Integrity):** `Luhn + RuPay/Global BIN`, `Verhoeff D5 + UIDAI 2–9`, distinct `[REDACTED_GSTIN]` classification with inner PAN unpacking, and a transparent `Spared False Positives` ledger.
- **Layer 2 (Adversarial Post-Redaction Mosaic Auditing):** `Attacker's X-Ray` inversion model, Shannon self-information bit scoring, detection of residual person names/locations, CSV $k$-anonymity & $l$-diversity, and 1-click surgical generalization (`Break Mosaic Risk`).
- **Layer 3 (Live Falsifiable Zero-Egress Proof):** Browser-enforced CSP `connect-src 'none'`, interactive 3-vector `Simulate Exfiltration Attack` console, real-time `securitypolicyviolation` block ledger, and Web Crypto SHA-256 Audit Receipt.

---

## 🧭 2. Multi-Page Application (MPA) Architecture & Routing

MosaicZero separates concerns cleanly into three dedicated application pages powered by a zero-persistence in-memory state engine (`src/lib/sessionStore.ts` & `src/lib/router.ts`):

```
                        ┌────────────────────────────────────────┐
                        │          Spatial Top Navbar            │
                        │ (Live CSP Indicator · Outbound 0 B)    │
                        └───────┬────────────────┬───────────────┘
                                │                │
               ┌────────────────┴───┐        ┌───┴────────────────┐
               ▼                    ▼        ▼                    ▼
     / (Landing Page)         /studio (Workstation)      /proof (Proof Chamber)
   • Spatial Hero & Statement • Sunken Split-Diff Well   • CSP Policy Status
   • Spatial X-Ray Card       • Tabular k-Anonymity      • 3-Vector Attack Test
   • 3 Core Pillars           • Floating Glass Command   • Real-Time Block Ledger
   • Direct Sample Launchers    Dock (Mode/Tags/Wipe)    • SHA-256 Receipt Viewer
   • File Upload / Scratchpad • Attacker's X-Ray Rail
```

### Route Breakdown

#### 1. `/` — Landing & Benchmark Launcher
- **Pure Intentionality:** Stripped of all empty workspace controls (`No file loaded`, disabled buttons, empty diff panes).
- **Spatial Hero:** Editorial title (*"Redaction is not privacy. Break the mosaic before you export."*).
- **Interactive Spatial X-Ray Card:** Live visual representation of surviving Shannon identifying entropy (22.80 bits > 22.74 bits) and cohort collapse.
- **Direct Sample Launchers:** One-click launch into `/studio` for:
  - *Scenario 1 (Prose):* Noisy Indian fintech support ticket with 6 PII types, 3 spared traps, and surviving quasi-identifiers.
  - *Scenario 2 (Tabular CSV):* 15-row Pune hospital export with $k=1$ unique rows and quoted commas.
  - *Direct triggers:* `Upload .txt / .csv` and `Blank Scratchpad`.

#### 2. `/studio` — Active Redaction & X-Ray Audit Workstation
- **Full-Height Workspace (`100dvh`):** Zero clutter, maximizing editorial focus on data.
- **Recessed Sunken Diff Well:** Dual synchronized panes (Original Left with clickable Forensic Proof Popovers vs. Sanitized Right with Attacker's X-Ray highlights). Also renders structured RFC-4180 CSV tables with $k=1$ unique row callouts.
- **Elevated Glass Inspector Rail:** Persistent 3-tab inspector:
  1. *Entity Counts & Utility %*
  2. *Mosaic Risk & Population Baseline* (Pune 7M, National 1.4B, Org 5k)
  3. *Spared False Positives* (rejection proofs for preserved business IDs)
- **Floating Command Dock:** Floating smoked-glass pill with flex control for:
  - `Full` | `Partial` | `Pseudonym` modes
  - `Typed Tags` vs. `Plain [REDACTED]`
  - `Attacker's X-Ray` toggle
  - `Wipe Memory` volatile memory purge

#### 3. `/proof` — Zero-Egress Chamber & Cryptographic Receipts
- **Dedicated Forensic Verification Page:** Replaces cramped side drawers.
- **CSP Status Banner:** Live browser validation of `<meta http-equiv="Content-Security-Policy" content="... connect-src 'none'">`.
- **Canary Exfiltration Attack Console:** Fires real `fetch()`, `XMLHttpRequest`, and `navigator.sendBeacon()` requests carrying synthetic canaries (`MZ-CANARY-...`).
- **Kernel Violation Stream:** Live captures browser `securitypolicyviolation` events showing red `blocked:csp` entries.
- **Web Crypto SHA-256 Audit Receipt:** Instant generation and JSON export of zero-PII compliance certificates bound to input/output hashes and zero network egress.

---

## 🎨 3. Obsidian Spatial UI Design System

MosaicZero rejects generic AI template tropes (lavender gradients, neon borders, sparkle icons, uniform white cards):

- **Obsidian Spatial Canvas:** Deep matte obsidian background (`#070B14`) with subtle radial depth gradients (`rgba(56, 189, 248, 0.08)`) and precision-engineered hairline grids (`rgba(255, 255, 255, 0.02)`).
- **Physical Z-Axis Layering:**
  - **Layer 0 (Canvas):** Dark matte obsidian foundation.
  - **Layer 1 (Recessed Wells):** Sunken code and diff wells (`#0A0F1C`) with inner shadows (`box-shadow: inset 0 2px 4px rgba(0,0,0,0.7)`) and subtle hairline borders (`rgba(255,255,255,0.06)`).
  - **Layer 2 (Elevated Glass):** Smoked translucent panels (`rgba(15, 23, 42, 0.72)`, `backdrop-filter: blur(24px)`) featuring a 1px top-edge specular highlight (`rgba(255, 255, 255, 0.12)`) simulating overhead lighting.
  - **Layer 3 (Floating Command Dock):** Ergonomic floating command bar (`rgba(10, 15, 28, 0.82)`) with subtle cyan glow (`rgba(56, 189, 248, 0.08)`).
- **Bespoke Typography & Color Discipline:**
  - Heading & body typography in `Inter` / system display sans with tight negative tracking (`-0.011em`).
  - Strict `JetBrains Mono` / monospace tabular numbers (`font-variant-numeric: tabular-nums`) for all mathematical formulas, hashes, and diff views.
  - **Color Palette:** 85% muted slate/zinc neutrals, electric cyan (`#38BDF8`) for proofs/selections, emerald (`#10B981`) for `0 B Outbound` and spared traps, and crimson/amber (`#EF4444` / `#F59E0B`) strictly for singling-out risks and PII spans.

---

## 🔬 4. Detection & Mathematical Verification Engine

| Entity Type | Validation & Forensic Algorithm | Masking Behavior |
| :--- | :--- | :--- |
| **Aadhaar** | 12-digit match $\to$ UIDAI leading-digit `2–9` $\to$ **Verhoeff D5 Checksum** | Full: `[REDACTED_AADHAAR]`<br>Partial: `XXXX XXXX 7561` (UIDAI Standard)<br>Pseudo: `AADHAAR_01` |
| **Credit Card** | 13–19 digits $\to$ **Luhn Mod-10** $\to$ **BIN Network Match** (RuPay `60,65,81,82,508,353,356`, Visa, MC, Amex, Discover) + negative-context filter | Full: `[REDACTED_CARD]`<br>Partial: `**** **** **** 4585`<br>Pseudo: `CARD_01` |
| **Indian PAN** | `[A-Z]{3}[PCHFATBLJG][A-Z]\d{4}[A-Z]` $\to$ decodes entity type (4th char) & surname (5th char) | Full: `[REDACTED_PAN]`<br>Partial: `XXXXX4821X` (hides chars 4–5)<br>Pseudo: `PAN_01` |
| **Indian GSTIN** | 15-char regex $\to$ **Extracts & unpacks embedded PAN** at positions 3–12 | Full: `[REDACTED_GSTIN]`<br>Partial: `27XXXXX4821X1Z5`<br>Pseudo: `PAN_01` |
| **Email** | RFC regex handling subdomains, aliases, and `.co.in` | Full: `[REDACTED_EMAIL]`<br>Partial: `r***a@f***.in`<br>Pseudo: `USER_01` |
| **Phone** | Indian (`+91`, `0`, or 10-digit starting `6–9`) & E.164 with `(?<!\d)...(?!\d)` digit boundaries | Full: `[REDACTED_PHONE]`<br>Partial: `+91-XXXXXX2233`<br>Pseudo: `PHONE_01` |
| **IP Address** | Strict IPv4 (`0–255` octets) & compressed/full IPv6; RFC 1918 private vs public classification | Full: `[REDACTED_IP]`<br>Partial: `103.21.*.*`<br>Pseudo: `IP_01` |
| **Residual QIs** | Shannon bits: PIN `7.2b`, DOB `14.6b`, Age `6.3b`, Gender `1.0b`, Names `8.5b`, Locations `5.5b` | Surgical Generalization:<br>`411045` $\to$ `411xxx`<br>`14/08/1991` $\to$ `Age 30–39`<br>`Kothrud, Pune` $\to$ `Western Metro Region` |

---

## 🛠️ 5. Build & Installation Instructions

### Prerequisites
- Node.js `v18.0.0` or higher
- `npm` or `pnpm`

### Local Development
```bash
# Clone the repository
git clone https://github.com/your-org/mosaic-zero.git
cd mosaic-zero

# Install dependencies (strictly minimal: react, react-dom, lucide-react, tailwindcss, vite)
npm install

# Start Vite development server
npm run dev
```

### Production Build & Verification
```bash
# Compile TypeScript and build static bundle (injects CSP connect-src 'none')
npm run build

# Preview production build locally in true zero-egress mode
npm run preview
```

---

## 🧪 6. Test Edge Cases & Verification Scenarios

1. **RuPay Card Verification:** Load `6521 4800 9312 4585` $\to$ Identified as RuPay card (passes Luhn + RuPay BIN `6521`).
2. **Luhn-Passing Order ID Trap:** Load `Order ID: 9102483756192049` $\to$ **Spared** (passes Luhn, but no BIN match and adjacent to `order` negative keyword).
3. **Valid Aadhaar:** Load `4829 3104 7561` $\to$ Identified as Aadhaar (passes Verhoeff D5 + UIDAI leading digit 4).
4. **Leading-Zero Aadhaar Trap:** Load `0829 3104 7567` $\to$ **Spared** (starts with `0`, UIDAI requires 2–9).
5. **GSTIN Classification & PAN Unpacking:** Load `27BKGPS4821M1Z5` $\to$ Classifies distinctly as `[REDACTED_GSTIN]` in typed mode; clicking shows inner PAN `BKGPS4821M` (Individual, Surname `S`).
6. **Surviving Persona / Location Detection:** Text containing `Rohan Sharma` and `Kothrud, Pune` triggers residual quasi-identifier flags and collapses upon clicking **"Break Mosaic Risk"**.
7. **Exfiltration Attack Test:** Navigate to `/proof`, click **"Simulate Exfiltration Attack"** $\to$ observe 3 red `(blocked:csp)` browser kernel blocks and zero network egress.
