# Vectra Apps — Masterplan Conformance Audit & Execution Blueprint

**Specification:** Dropbox `/Vectra_Apps_Masterplan_Working_Draft_0.3.docx` (working masterplan v0.2, integrated PWE; source of truth)  
**Repository:** `lostlilbot/vectra-apps`  
**Audit branch:** `p3-browser-evidence-workflow`  
**Audit date:** 2026-12-05  
**Status:** Evidence-based baseline; implementation is in progress. This document does not represent a release certification.

## 1. Executive finding

The repository is not yet the product described by the masterplan. It is an early V001 PWA/workspace with Supabase authentication and task persistence, a set of capability labels, a public-page reader, and an MCP server exposing a catalogue/planner plus private browser-snapshot tools. It does not yet provide the unified ChatGPT-powered Alex experience, complete Personal Working Environment, cross-capability execution, controlled document studio, full browser operation, or the end-to-end workflows described by the masterplan.

The previous `api/alex.ts` implementation used Google Gemini `gemini-2.5-flash-lite` and required `GEMINI_FREE_API_KEY`. This directly contradicted the masterplan's exclusive ChatGPT foundation and prohibition on a separate AI engine or paid external AI API without an explicit product decision. That provider implementation has been removed in commit `fdbb8ac4ad47c24e9e50ccb5e9470f96904b9b9c`. The endpoint now fails closed with HTTP 501 and an explicit architecture explanation. This is an honest interim state, not an implementation of ChatGPT inside Vercel.

**Critical feasibility boundary:** a standalone Vercel PWA cannot call ChatGPT's private internal model or inherit the user's ChatGPT session, subscription, tools, or quota. The masterplan itself recognises this. The supported direction is to prove and deliver the ChatGPT-native experience (MCP/App surface and authorised ChatGPT tools) while retaining the hosted PWA as an optional account/workspace/companion surface only where its functions are genuinely supported. Do not proxy ChatGPT credentials, scrape ChatGPT, imitate internal endpoints, or substitute an external model. Do not promise that a standalone Android app has native ChatGPT intelligence until an officially supported route exists and has been tested.

## 2. Masterplan conformance matrix

Legend: **Implemented (partial)** means a foundation exists but acceptance criteria are not met. **Not implemented** means no adequate implementation/evidence was found. **Blocked by platform** means the stated experience cannot be delivered by the current standalone PWA architecture alone.

| Masterplan area | Baseline evidence | Status | Required outcome |
|---|---|---|---|
| One unified product / one Alex | PWA has capability cards; MCP has catalogue and objective planner. No actual central ChatGPT orchestration. | Partial | One ChatGPT-native Alex entry point, consistent instructions, shared task context and capability routing. |
| Free core product | README states free forever; Supabase/Vercel and external service quotas/costs are not fully audited. | Partial | Cost register, free-tier verification, budget guardrails, no paid fallback, no surprise charges. |
| Brand / visual system | PWA includes Vectra styling; full visual QA not completed. | Partial | Match restrained palette, typography, accessibility, consistent brand and bilingual UI. |
| Android-first, English/Spanish | Responsive PWA and language toggle exist. Full content/flows not proven. | Partial | Device testing, full translation coverage, language persistence and accessible touch UX. |
| PWE onboarding | Preferences include language and primary goal; setup is a small modal. | Partial | Optional conversational Quick Start and Complete Setup, editable profile, pause/resume, explicit user approval of durable inferences, workspace separation. |
| Alex identity and behavioural standards | Some prompt strings and capability descriptions exist; no full behavioural benchmark. | Partial | Versioned Alex operating specification, test corpus, weighted benchmark, critical-failure overrides. |
| Unified capability sections | Nine sections and Browser Operator label/catalogue exist; most are UI/planning only. | Partial | Each section has capability contract, real tool-backed workflow, status, permissions, evidence and failure handling. |
| Cross-section workflows | MCP planner selects labels/steps; does not execute or hand off between tools. | Not implemented | Shared task graph with inputs/outputs, approvals, retries, audit and resumability. |
| Research/evidence/matching | Vectra Honduras research tables exist; PWA general-purpose evidence workflow limited. | Partial | Provenance schema, active/expired validation, qualification standards, conflict/exclusion checks and traceable matching. |
| Document Studio | No complete controlled renderer / template QA evidenced. | Not implemented | Structured document model, templates, Word/PDF generation, render inspection, versioning and test suite. |
| Technical foundation | PWA, Supabase and MCP code exist. ChatGPT connection not proven end-to-end. | Partial / critical blocker | ChatGPT-native supported delivery route and capability registry; no external model engine. |
| Browser Operator | Public URL reader and desktop snapshot bridge exist. MCP description explicitly says no remote click/navigation/form filling/submission. | Partial | Read-only, guided interaction and approval-gated consequential-action levels; Android limitations clearly shown. |
| Privacy/security/permissions | RLS enabled; broad grants and missing policies in internal tables; advisor warnings. | Failing | Least privilege, tenant isolation, policy tests, secret handling, consent/approval gates, audit logging. |
| Commercial model | README / UI has product positioning; Vectra Services execution model is not fully built. | Partial | Separate free app vs optional services; no intrusive upsell; transparent scope/prices; sponsor independence. |
| Vectra Honduras pilot | Separate research schema and evidence pipeline exist. | Partial | Use pilot to validate research, consent, matching, correspondence, documents and follow-up without overclaiming. |
| Measurement / quality | Research run/evidence ledgers exist; no complete Alex benchmark or end-to-end dashboard. | Partial | Outcome measures, test evidence, reliability, provenance, task completion and defect rates. |
| Release discipline | Vercel preview/production deployments exist; no complete release gate suite. | Partial | Automated checks, integration/security tests, staged release, rollback and truthful status reporting. |

## 3. Baseline audit findings

### 3.1 Architecture and code

1. `api/alex.ts` previously called Google Gemini directly. This violated the approved AI foundation. Removed in commit `fdbb8ac`; endpoint is deliberately disabled (501) until a compliant ChatGPT-native interaction route is proven.
2. `api/mcp.ts` exposes `vectra_capability_catalog`, `vectra_plan_work`, `vectra_operating_principles`, `vectra_list_browser_pages`, and `vectra_get_browser_page`. The first three are catalogue/planning/policy tools, not an executing Alex agent.
3. The two browser-page tools accept a Supabase bearer token on the MCP transport and use user-scoped Supabase access. This is not equivalent to a fully tested OAuth flow or proof of ChatGPT tool invocation. The server's authentication challenge advertises a fixed canonical metadata URL; canonical/preview host consistency must be checked.
4. Browser Operator is explicitly read-only for the current bridge; no remote browser control is implemented. Android Chrome does not support ordinary desktop extensions, and the app must not imply otherwise.
5. `src/App.tsx` persists tasks and calls `/api/alex`; after the provider removal that execution route is intentionally unavailable. The separate `/api/read-page` flow reads a public URL and stores extracted content, but is not AI reasoning and does not independently verify page claims.
6. Capability cards are not proof of capability execution. Every capability must remain visibly marked as planned/available/blocked until its own acceptance tests pass.
7. The current MCP widget is a plan display, not a complete app or agent runtime.
8. The masterplan's distribution question remains unresolved: no supported ChatGPT-native route has yet been proven to deliver the intended experience to end users.

### 3.2 Database and security

Live Supabase project: `xsastfkohggssiuxixgf` (Postgres 17). At audit time the database contained user/workspace/task tables, browser bridge tables, and Vectra research intelligence tables. RLS was enabled on the inspected public tables.

Supabase Security Advisor findings:
- Six tables have RLS enabled but no policies: `browser_pairing_attempts`, `vectra_opportunities`, `vectra_opportunity_evidence`, `vectra_research_exclusions`, `vectra_research_runs`, `vectra_research_sources`.
- Leaked-password protection is disabled.
- The grant inspection showed broad `anon` and `authenticated` table privileges (including DELETE, TRUNCATE, REFERENCES and TRIGGER) across application tables. RLS may currently block row access where no policies exist, but these grants violate least-privilege and should not remain.
- Performance Advisor reported five foreign keys without covering indexes and seven RLS policies with per-row auth function evaluation.
- Unused-index INFO findings are not grounds for automatic deletion; reassess only after workload evidence.

**Important:** the initial policy/grant SQL inspection returned the grant result but did not provide a reliable policy result in the same response. Exact policy definitions and effective role privileges must be separately re-queried before any database mutation. No destructive database changes were made as part of this audit.

### 3.3 Database shape observed

Core user tables: `profiles`, `workspaces`, `workspace_members`, `user_preferences`, `tasks`, `audit_events`.  
Browser bridge tables: `browser_pairing_codes`, `browser_bridge_tokens`, `browser_page_snapshots`, `browser_pairing_attempts`.  
Research tables include `vectra_research_runs`, `vectra_research_sources`, `vectra_opportunities`, `vectra_opportunity_evidence`, `vectra_research_exclusions`.

Five migrations were reported by the live database: `20261204203150_add_task_plans`, `20261204204742_browser_bridge_pairing_and_snapshots`, `20261204205614_browser_pairing_rate_limits`, `20261204210122_browser_pairing_attempt_retention_index`, `20261204230531_vectra_research_intelligence_ledger`. Repository migration files and remote migration history must be reconciled exactly before further DDL.

## 4. Target architecture

### 4.1 Product surfaces

**Surface A — ChatGPT-native Vectra Apps (primary intelligence surface)**
- One custom, versioned Alex operating specification and one MCP/App server.
- The ChatGPT conversation is the intelligence interface. The MCP server provides Vectra-specific tools, resources and structured UI.
- Native ChatGPT tools/connectors are used only when actually available and authorised by the user.
- No attempt to copy ChatGPT's internal model, use private APIs, store ChatGPT credentials, or route user prompts to an external LLM.
- Tool calls must expose status, evidence, source provenance, permissions and completion state.

**Surface B — Vectra PWA (companion/workspace surface)**
- Account, optional PWE, projects, task history, evidence records, document library, capability status and public website reading.
- It may provide deterministic workflows and call permitted Vectra backend services.
- It must not pretend to contain ChatGPT's intelligence. Where a task needs ChatGPT, provide an explicit handoff/open-in-ChatGPT route if the supported platform allows it.
- Do not keep a fake AI chat box that returns static plans or an unavailable endpoint.

### 4.2 Core services

1. **Alex Core specification:** identity, language, judgement, tool-selection, evidence, consent, error recovery, memory boundaries and truthful status language.
2. **Capability Registry:** capability ID, contract, supported surface, tool mapping, inputs, outputs, scopes, costs/quotas, failure modes, evidence requirements, status and acceptance tests.
3. **PWE service:** optional user profile, workspaces, project context, preferences, exclusions and explicit user-approved durable facts.
4. **Task Orchestrator:** task graph, step dependencies, owner, state, retry policy, pause/resume, approval gates, audit events and idempotency.
5. **Connector Manager:** user-authorised native/connected tools; least privilege; token isolation; revoke and test status.
6. **Evidence service:** immutable source references, capture date, publication date, excerpts, verification status, confidence and claims supported.
7. **Document Studio:** structured content model, template renderer, file generation, render inspection and version history.
8. **Browser Operator:** read-only public reader; optional user-owned desktop bridge; guided action layer; explicit approval for consequential actions.
9. **Budget/Cost Guard:** no paid AI providers, no paid fallback, no metered services without owner approval; show external quotas and cost boundaries.
10. **Audit/Observability:** append-only event trail for tool actions, approvals, source reads, errors and state transitions; redact secrets.

### 4.3 Data boundaries

- Personal, Business, Research and Creative workspaces are isolated by membership and explicit context routing.
- Founder accounts are never shared with other users.
- Private Vectra Honduras exclusions remain in that workspace; the known CCIS exclusion and Valeriano-associated exclusion must be applied to relevant Vectra Honduras prospecting only, never globally to other users.
- Public research evidence is distinct from private correspondence and credentials.
- Service-role credentials remain server-only. Never use user-editable metadata for authorisation.
- No cross-tenant query may rely on client-supplied owner IDs alone.

## 5. Ordered implementation programme and acceptance gates

### Gate 0 — Baseline freeze and source/database reconciliation
- Freeze production; all work on a dedicated feature branch and preview deployments.
- Inventory every tracked source file, route, dependency, environment variable name (never values), Supabase migration and live schema object.
- Compare all repository migrations with remote migration history; identify drift before DDL.
- Establish reproducible local build, typecheck, lint, unit tests and dependency audit.
- Record deployment aliases, environment scopes and canonical MCP URLs.
**Exit:** exact source/database inventory; no unexplained migration drift; reproducible clean build; production untouched.

### Gate 1 — Security and identity foundation
- Query exact `pg_policies`, role grants, schema/table/function privileges, triggers and security-definer functions.
- Define intended access matrix for each table. Revoke broad privileges from `anon`; grant only required operations to `authenticated`; use narrowly scoped policies for user-owned tables.
- For internal research tables, either create explicit owner/admin-only access via a secure backend design or revoke direct API privileges entirely. Do not add permissive policies merely to silence the advisor.
- Add explicit policies to any table that legitimately needs direct client access; ensure UPDATE has SELECT and WITH CHECK ownership constraints.
- Add indexes for real foreign-key access patterns.
- Enable leaked-password protection only after checking supported project settings and effect on sign-in.
- Test two independent accounts for cross-tenant reads, inserts, updates, deletes and browser snapshots.
**Exit:** no unintended public grants; no advisor security findings except documented/accepted platform limitations; cross-account negative tests pass; no secrets in client bundle.

### Gate 2 — ChatGPT-native integration proof
- Verify MCP initialize, tools/list, resources/list and tools/call on the canonical deployed endpoint.
- Test public tool calls in ChatGPT and private tools through an actual user-authorised OAuth flow; do not ask users to paste tokens.
- Resolve OAuth protected-resource metadata, issuer, redirect, audience and canonical hostname consistency.
- Confirm a ChatGPT session can invoke a Vectra tool, receive structured results/UI, and continue reasoning with those results.
- Verify unauthenticated calls can access only public catalogue/planning tools; private data is inaccessible.
- Create a clear supported install/connect guide for end users.
**Exit:** successful documented ChatGPT → Vectra MCP → authorised tool → result round trip, including negative auth test. A successful GitHub/Supabase/Vercel connector call does not count as proof of the custom MCP endpoint.

### Gate 3 — Alex Core
- Publish a versioned Alex specification derived directly from masterplan section 4 and non-negotiable principles.
- Implement specialist modes as task routing, not independent personalities.
- Build behavioural evaluation set covering intent, evidence, challenge, honesty, permissions, tool failure, bilingual quality, continuity and user control.
- Score against masterplan weighting: intent 15%, research/evidence 20%, judgement/initiative 15%, execution 15%, accuracy/honesty 15%, communication 10%, continuity 5%, UX 5%.
- Critical honesty, privacy or permission failures are automatic failures regardless of aggregate score.
**Exit:** benchmark report, all critical tests pass, repeatable tool routing and no unsupported capability claims.

### Gate 4 — PWE and workspace model
- Conversational Quick Start (2–3 minute target) and Complete Setup; skip at every point.
- Capture language, style and immediate objective first; richer profile only with user choice.
- Editable profile sections: user, objectives, style, knowledge, projects, capabilities/connections, preferences, constraints.
- Pause/resume, review/approve inferred durable facts, delete/export controls, workspace isolation.
- Avoid collecting sensitive/unnecessary data.
**Exit:** bilingual onboarding tests, skip/resume/edit/export/delete tests, tenant isolation.

### Gate 5 — Unified PWA UX
- Android-first responsive navigation centred on Alex, one shared context with workspace switcher.
- Sections: Opportunity Hunter, Mail Monster, Marketing Magic, Data Detective, Matchmaker, Word Wizard, Document Magic, Radar Room, Brain Factory; Browser Operator is cross-cutting.
- Each capability has truthful state: available, preview, planned, blocked, failed.
- Show task status: researching, drafting, awaiting approval, completed, blocked, failed.
- Remove fake execution affordances. Use supported ChatGPT handoff for AI tasks.
- Full English/Spanish QA, accessibility, keyboard and touch tests.
**Exit:** all visible actions have real handlers; no dead cards; responsive tests on Android and desktop.

### Gate 6 — One complete end-to-end workflow
Use the masterplan's export opportunity campaign:
1. Opportunity Hunter discovers a real buyer requirement from authoritative sources.
2. Data Detective captures source, dates, quantities, terms and evidence.
3. Matchmaker checks supplier fit, eligibility, capacity and exclusions.
4. Marketing Magic prepares positioning only if required.
5. Mail Monster drafts personalised outreach; user reviews and approves before sending.
6. Radar Room records follow-up/monitoring only where supported.
- Persist each step, source, approval, result and failure state.
- Do not send emails, share private data or make introductions without explicit approval.
**Exit:** one real, permissioned, replayable workflow with provenance, approval and outcome; no simulated success.

### Gate 7 — Document Studio
- Define structured document schema and controlled templates.
- Produce Word/PDF with page breaks, tables, citations, headers/footers, metadata and bilingual content.
- Render and inspect outputs; preserve revisions.
- Run masterplan suite: one-page letter, five-page proposal, report with tables, bilingual doc, long table across pages, CV, newspaper article and Word-to-PDF.
**Exit:** files open correctly, layout inspected, source/citation integrity checked and defects recorded.

### Gate 8 — Capability expansion
Implement each capability as a real, independently tested contract:
- Opportunity Hunter: source registry, search, dedupe, eligibility, qualification.
- Data Detective: extraction, normalisation, verification and provenance.
- Matchmaker: explicit criteria, evidence scoring, exclusion and consent checks.
- Mail Monster: inbox review, draft, recipient/attachment checks, send approval, sent/delivered/read distinction.
- Marketing Magic: audience/positioning/content/campaign measurement.
- Word Wizard: drafting/editing/QA.
- Radar Room: source watches, dedupe, change detection, alerts.
- Brain Factory: objective decomposition and task coordination.
- Browser Operator: public read, authorised desktop guided interaction, approval-gated consequential actions.
No capability is marked live until its tests pass.
**Exit:** capability registry shows tested contract and limitations for each.

### Gate 9 — Vectra Honduras pilot
- Use separate Business workspace and preserve project exclusions.
- Validate research evidence, suppliers, buyer demand, matches, consent, correspondence and documents.
- Distinguish potential leads from verified demand, qualified matches and completed transactions.
- No public claim of established buyer/supplier network without evidence.
**Exit:** pilot report with outcome metrics and evidence links.

### Gate 10 — Release gates and operations
- Automated CI: install from lockfile, lint, typecheck, unit, integration, security and build.
- Preview deployment acceptance, smoke tests, auth and tenant isolation tests, MCP end-to-end test.
- Environment variable inventory and secret scan; dependency/SBOM review.
- Cost/usage review against free-only policy.
- Backups/recovery, audit-log retention and incident response.
- Release notes, rollback plan and truthful public stage description.
**Exit:** signed release checklist; no critical/high security defects; all mandatory tests pass; rollback tested; owner approval before production release.

## 6. Immediate remediation sequence

1. Finish current preview build for the provider-removal commit and verify the endpoint returns the intentional 501 response, not a build/runtime error.
2. Keep production deployment unchanged.
3. Complete Gate 0 inventory and reconcile migrations.
4. Complete Gate 1 security matrix before changing policies/grants. Security-sensitive DDL must be implemented as a reviewed migration and verified with advisors plus two-account tests.
5. Prove Gate 2 custom MCP end-to-end before claiming Alex Core exists.
6. Implement Gates 3–10 in order, with preview deploys and recorded evidence at every exit gate.

## 7. Explicit exclusions / prohibited shortcuts

- No Gemini, OpenAI API, Anthropic API, other model API, hosted model proxy, paid fallback or external AI engine unless the owner explicitly changes the masterplan.
- No private ChatGPT endpoints, credential scraping, cookie reuse or proxying ChatGPT sessions.
- No claim that the PWA inherits ChatGPT tools, plan, session or quota.
- No claim that a capability is operational because a button, card, catalogue entry or plan exists.
- No production deployment, paid provisioning, billing change, user outreach, message send, publishing or external commitment without the relevant explicit approval.
- No broad RLS policy added just to clear an advisor warning.
- No destructive migration or data cleanup without backup, impact analysis and verified rollback.
- No global application of Vectra Honduras private exclusions to other tenants.

## 8. Release definition

Vectra Apps is ready for public release only when the supported ChatGPT-native experience is proven, Alex passes its behavioural benchmark, PWE and bilingual UX pass, the end-to-end workflow is real and repeatable, document tests pass, security and tenant isolation tests pass, all advertised capability states are accurate, costs are transparent, and rollback is verified.

Until then the product must be labelled accurately as a prototype / development build. A READY Vercel deployment means only that the deployment built and deployed; it does not certify the product.
