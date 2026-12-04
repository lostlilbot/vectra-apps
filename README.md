# Vectra Apps

**Intelligence for everyone. Results with Vectra.**

Vectra Apps is a unified, bilingual (English/Spanish), mobile-first working environment centred on Alex.

## Core Promise

**Vectra Apps is FREE FOREVER.**

No subscriptions, paid tiers, advertising, sponsored placements, or artificial feature restrictions. Third-party infrastructure and services may have independent limits or costs; these must be transparent, and no chargeable action may be taken without explicit approval.

## Product Principles

- One unified application and one central assistant: Alex.
- Android-first, responsive and installable as a PWA.
- English and Spanish throughout.
- Users bring and authorise their own accounts and connectors.
- Strict separation of user data, credentials and activity.
- Privacy, security and least-privilege access by design.
- Efficient use of AI, APIs, compute and storage.
- No dependence on the founder's personal accounts for user operations.
- No paid AI provider or replacement engine without owner approval.

## Working Capabilities

- Opportunity Hunter — opportunities and procurement intelligence.
- Mail Monster — correspondence and follow-up.
- Marketing Magic — marketing and content.
- Data Detective — research and verification.
- Matchmaker — supplier, buyer and partner matching.
- Word Wizard — writing and proposals.
- Document Magic — document creation and quality assurance.
- Radar Room — monitoring and market intelligence.
- Brain Factory — analysis and strategic planning.

Names are provisional.

## Current V001 Implementation

- Public Vercel production deployment is READY: https://vectra-apps.vercel.app
- Public deployment protection is disabled; the application provides its own account authentication.
- Supabase Auth client is integrated for email/password sign-up and sign-in.
- New-user database trigger provisions a profile, preferences, private workspace, owner membership and audit event.
- Six core tables exist: profiles, workspaces, workspace_members, user_preferences, tasks and audit_events.
- Row Level Security is enabled on all six tables with owner/member policies.
- Language preference and primary goal save to the user's account.
- Task briefs can be saved and retrieved from the authenticated user's workspace.
- Nine capability areas are represented in the interface.

## Not Yet Implemented / Verified

- Alex's AI execution/orchestration engine is not connected.
- External connectors (Gmail, Drive, Dropbox, WhatsApp, etc.) are not connected.
- Capability-specific execution workflows and result generation are not active.
- End-to-end sign-up, email confirmation and sign-in need a real user-account test.
- Cross-account isolation needs a two-account integration test; policy definitions and RLS status have been inspected, but that test has not yet been performed.
- Vercel build success is verified; it is not a substitute for end-to-end functional or security testing.

## Architecture and Security

The intended architecture includes a central Alex orchestrator, Personal Working Environment (PWE), Connector Manager, shared task-state engine, context management, evidence provenance, resource budgets, audit logging, backups and recovery controls.

Security claims require implementation and verification. The current database has RLS enabled on all six application tables. The Supabase security advisor currently reports no security findings. This is an initial check, not a complete independent security audit.

## Development Rule

Build deliberately. Verify every consequential result. Never claim an action succeeded until it has been confirmed.
