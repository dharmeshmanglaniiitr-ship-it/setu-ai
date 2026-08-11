# Setu AI — Exhaustive Product Requirements

**Document type:** Product requirements and implementation reference  
**Product:** Setu AI  
**Audience:** Product, design, engineering, QA, operations, demo reviewers, and future AI agents  
**Last verified:** 2026-08-11 IST  
**Repository:** https://github.com/dharmeshmanglaniiitr-ship-it/setu-ai  
**Production:** https://setu-ai-worker.dharmesh-manglani-iitr.workers.dev/  
**Observability:** https://setu-ai-worker.dharmesh-manglani-iitr.workers.dev/observability  
**Verified repository revision:** `a90a9f8`  
**Verified test baseline:** 36 automated tests passing across 9 test files  

---

## 1. Purpose of this document

This document is the single, exhaustive product reference for Setu AI. It consolidates the original product brief, the P0 agent-crew specification, every implemented upgrade, current production behavior, external integrations, detailed data and API contracts, safety rules, UX requirements, operational requirements, test gates, and known gaps.

This document deliberately separates:

- **Implemented and production-deployed behavior** — verified in the current repository and production deployment.
- **Implemented but environment-dependent behavior** — code exists, but a credential, local gateway, external provider, or owner action is needed.
- **Required next-stage behavior** — part of the product requirement, but not yet production-complete.
- **Explicitly out-of-scope or prohibited behavior** — must not be implied in copy or demos.

This is the source to use when extending, reviewing, rebuilding, or demonstrating Setu AI. Earlier references to “Pinpoint” are obsolete; the product name is **Setu AI** everywhere.

---

## 2. Product summary

Setu AI is an AI-operated growth service for established local businesses in India. It evaluates what customers can publicly see about a business on Google, explains the most important gaps in plain English, prepares concrete improvements, lets the owner review and approve those improvements, and supports a Telegram-based sales and onboarding journey.

The product is not an agency-management dashboard. Setu AI itself acts as the service layer for the business owner.

### 2.1 Core promise

> Help an established local business become easier to find, easier to trust, and easier to choose.

The product is framed around four owner outcomes:

1. **More presence** — be visible where customers are already searching.
2. **More customers** — turn visibility and trust into calls, visits, bookings, and enquiries.
3. **More revenue** — convert discovery into sustainable business growth.
4. **Stronger word of mouth** — make the reputation the owner has earned work harder online.

### 2.2 Core funnel

```text
Landing page
  → Google Maps/share link
  → public-profile retrieval
  → deterministic 10-factor audit
  → score + top findings
  → contact capture
  → complete report on the website
  → optional Telegram copy and conversation
  → report-grounded website adviser
  → “Fix my listing” manager/specialist plan
  → owner approval queue
  → ₹999/month offer with a 30-day free trial
  → Dodo checkout
  → payment webhook
  → onboarding
  → future owner-authorized Google publishing
```

### 2.3 Business model

- One plan: **₹999/month**.
- Trial: **30 days free**.
- Billing currency: INR.
- Current Dodo mode: **test**.
- Supported checkout methods in the current payload: UPI Collect, credit card, and debit card.
- “₹0 today” or equivalent language may be shown only when the returned checkout actually confirms the trial behavior.
- The user must be able to cancel the subscription.
- The free public audit must be clearly distinguished from the paid service trial.

---

## 3. Product principles and non-negotiable rules

### 3.1 Owner-first

- Setu AI serves the business owner directly.
- Treat the owner as an experienced, capable professional.
- Do not frame the owner as unsophisticated or imply that their established business lacks credibility.
- Use “business” and “business owner.” Do not use “shop” or “shopkeeper” in customer-facing copy.

### 3.2 Outcome-led language

Prefer:

- Be found
- More customers
- More calls, visits, bookings, and enquiries
- Earn more
- Stronger word of mouth
- The reputation you have earned

Avoid customer-facing jargon such as:

- GBP
- SEO
- NAP
- Optimization/optimisation as a headline concept
- Technical crawler or API terminology

Avoid diminishing or bargain-oriented words such as:

- cheap
- tiny
- little
- shopkeeper
- “just” or “only” when it minimizes the owner’s business or the service

### 3.3 Website-first report delivery

- Contact capture unlocks the complete report on the website.
- Telegram is an optional parallel delivery and conversation channel.
- Telegram must never be a gate that prevents access to the website report.
- The complete report remains visible while chat or fix-plan features are used.

### 3.4 Public evidence only

- The audit score is based only on public information actually retrieved.
- AI may explain, draft, prioritize, and prepare actions, but must not alter the deterministic audit score.
- Never fabricate calls, clicks, direction requests, rankings, customer activity, reviews, offers, services, FAQs, opening hours, or owner-only metrics.
- Calls, clicks, and direction requests are owner-only Google performance metrics and must be described as unavailable until authorized owner access exists.

### 3.5 Approval before external action

- Every post, reply, owner message, or profile change is approval-gated.
- A “Prepared for approval” badge alone is not sufficient; the owner must have explicit Approve and Reject/Skip controls.
- Approval records intent but does not itself publish anything.
- Publishing remains disabled until the owner connects authorized Google access.
- Never request a Google password.
- Negative reviews always require human review.
- Fake or incentivized reviews are prohibited.

### 3.6 No false completion claims

Do not claim:

- A Google profile has been changed when only a draft was prepared.
- A post or review reply was published without an actual provider confirmation.
- Payment succeeded unless the payment state is persisted as paid/onboarding.
- Telegram delivery succeeded unless the gateway confirms delivery.
- The cloud Telegram migration is complete until the remote gateway survives logout/reboot and passes text, deep-link, voice, checkout, and onboarding checks.

---

## 4. Personas and jobs to be done

### 4.1 Primary persona: established local business owner

Examples include:

- Doctor or clinic owner
- Salon owner
- Gym owner
- Restaurant or café owner
- Professional-services owner
- Coaching center owner
- Any local business that customers discover through Google

Primary jobs:

- Understand how the business appears to potential customers.
- Identify the most important public-profile gaps.
- Know what to fix first and why it matters.
- Receive complete, ready-to-review improvements.
- Approve work without learning technical terminology.
- Keep the business active and trustworthy online.
- Get support through a familiar messaging channel.

### 4.2 Secondary persona: Setu operator/demo reviewer

Primary jobs:

- See a real audit run against a real public profile.
- Review historical multi-agent traces.
- Understand the manager-to-specialist sequence.
- Verify inputs, outputs, duration, tokens, and failures.
- Confirm that approval and payment state persist.
- Demonstrate the product quickly using the hosted video, production site, and source code.

### 4.3 Future persona: authorized business collaborator

Future jobs:

- Supply photos, services, prices, opening hours, FAQs, and links.
- Review negative-response drafts.
- Connect owner-authorized Google access.
- Approve or reject proposed publishing actions.

---

## 5. Success criteria and product metrics

### 5.1 Funnel metrics

The product should measure:

- Landing-page audit starts
- Successful audits
- Audit failures by reason
- Contact-capture completion rate
- Complete-report unlock rate
- Telegram deep-link click rate
- Telegram `/start <leadId>` completion rate
- Website report-chat usage
- Fix-plan generation rate
- Solution approval/rejection rate
- Checkout creation rate
- Checkout completion rate
- Trial activation rate
- Onboarding completion rate

### 5.2 Product quality metrics

- Audit success rate by input type
- Median and average audit runtime
- Share-link resolution success rate
- Percentage of audit runs with exactly ten findings
- Percentage of report answers grounded in the saved report
- Percentage of fix plans reused rather than duplicated
- Provider-reported token usage by workflow
- Failure rate by agent role and external provider

### 5.3 Current observability summary

The production dashboard must summarize the loaded trace window with:

- Runs captured
- Success rate
- Average runtime
- Participating agent roles
- Distinct workflows
- Provider-reported tokens

These are statistics for the loaded history window, not guaranteed lifetime totals.

---

## 6. Scope and implementation-status matrix

Status definitions:

- **LIVE:** Implemented, deployed, and production-smoke-tested.
- **IMPLEMENTED / DEPENDENT:** Code exists but depends on a local service, credential, provider state, or unverified external lifecycle.
- **PARTIAL:** A useful slice exists, but the complete requirement is not satisfied.
- **PLANNED:** Required for the complete product but not implemented.
- **PROHIBITED:** Must not be implemented or claimed without explicit authorization.

| Capability | Status | Notes |
|---|---|---|
| Outcome-led landing page | LIVE | Self-contained `index.html` with inline CSS/JS |
| Google Maps link audit | LIVE | Cloudflare Worker + Apify |
| `maps.app.goo.gl` audit | LIVE | Supported through redirect/crawler behavior |
| `share.google` audit | LIVE | Explicit multi-stage resolver with edge fallback |
| Business-name backend search | LIVE resilience path | Kept server-side; not advertised as the intended form input |
| Official Google Places API enrichment | IMPLEMENTED / DEPENDENT | Best-effort `place_id` and core public fields resolved alongside the Apify-scored result; requires `GOOGLE_PLACES_API_KEY`; supplements rather than replaces Apify (Places API caps reviews at 5 and does not expose owner review replies); never blocks the audit or changes the score if absent or failing |
| Deterministic 10-factor score | LIVE | Weighted sum; no AI scoring |
| 30-second progress loader | LIVE | Time estimate, progress, stages, success/error states |
| Lead capture | LIVE | Name, E.164 phone, email |
| Complete on-page report | LIVE | All ten findings after lead capture |
| Telegram deep link | LIVE URL generation | Runtime response depends on Hermes gateway |
| Telegram report conversation | IMPLEMENTED / DEPENDENT | Hermes gateway currently runs on the laptop |
| Telegram voice transcription | IMPLEMENTED / DEPENDENT | ElevenLabs Scribe configured; gateway currently laptop-hosted |
| Website report adviser | LIVE | Saved-report grounding through OpenAI |
| Fix my listing manager plan | LIVE | Deterministic routing + OpenAI specialists |
| Fix-plan idempotence | LIVE | Existing tasks reused per lead |
| Per-solution approval | LIVE | Approve and Skip persist in Convex |
| Actual Google publishing | PLANNED | Requires owner-authorized access and provider integration |
| Actual review-reply publishing | PLANNED | Negative reviews must remain human-reviewed |
| Dodo checkout creation | IMPLEMENTED / DEPENDENT | Test mode; cloud endpoint exists |
| Signed Dodo webhook verification | LIVE code | Invalid signatures rejected; genuine end-to-end paid lifecycle still requires final proof |
| Payment idempotence | LIVE code | Deduplicated by provider webhook ID |
| Payment-triggered Telegram onboarding | PARTIAL | Worker callback exists; remote always-on Hermes gateway migration is pending |
| L3 observability | LIVE | Persistent runs and ordered steps |
| Observatory summary stats | LIVE | Six top-level statistics |
| Observatory search/filter | PLANNED/REGRESSION | Required, but not present in the current standalone deployed observatory |
| Hosted product demo | LIVE | Focused Cloudflare Stream player + explicit play overlay |
| Public source link | LIVE | GitHub links in nav and demo section |
| WhatsApp channel | PLANNED | Messaging layer should remain channel-agnostic |
| Lead-generation agent | PLANNED | Original P0 requirement, not production-complete |
| Reporting specialist with before/after delta | PLANNED | Current website report is deterministic; no complete before/after reporting agent |
| Always-on cloud Telegram gateway | IN PROGRESS | Oracle Always Free selected; VM not yet provisioned |

---

## 7. System architecture

### 7.1 Production architecture

```mermaid
flowchart LR
  Owner[Business owner browser]
  CF[Cloudflare Worker + static assets]
  Apify[Apify Google Places crawler]
  Places[Google Places API]
  Convex[(Convex)]
  OpenAI[OpenAI]
  Dodo[Dodo Payments]
  Hermes[Hermes Gateway]
  Telegram[Telegram]
  Eleven[ElevenLabs Scribe]

  Owner -->|audit, lead, chat, fix plan, approval| CF
  CF --> Apify
  CF -.->|best-effort place_id enrichment| Places
  CF --> Convex
  CF --> OpenAI
  CF --> Dodo
  Dodo -->|signed webhook| CF
  CF -->|payment event callback| Hermes
  Owner -->|deep link| Telegram
  Telegram <--> Hermes
  Hermes -->|internal bearer API| CF
  Hermes --> Eleven
```

### 7.2 Hosting responsibilities

#### Cloudflare Worker

Owns:

- Static landing page and SPA fallback
- `/api/*` public and internal routes
- Apify invocation
- Best-effort Google Places API enrichment (`place_id` and core public fields)
- Deterministic scoring
- Convex API coordination
- OpenAI website report chat
- OpenAI fix-plan specialists
- Dodo checkout creation
- Dodo webhook verification
- Payment callback to Hermes

#### Convex

Owns persistent:

- Businesses
- Audits
- Leads
- Telegram session bindings and states
- Payments
- Onboarding inputs
- Fix tasks
- Three-layer memory
- Observability runs and ordered steps

#### Hermes Gateway

Owns:

- Telegram polling and message handling
- `/start <leadId>` interpretation
- Report retrieval through the internal Worker API
- Telegram sales conversation
- Checkout request orchestration
- Telegram onboarding conversation
- Telegram voice-message ingestion and transcription routing
- Persistent Hermes sessions, skills, and memory

Current operational constraint: Hermes Gateway is supervised by macOS `launchd`; it stops when the laptop is off. The target is an Oracle Cloud Always Free Ubuntu VM with a systemd user service and linger enabled.

### 7.3 Frontend implementation constraint

The delivered landing page is intentionally a self-contained `index.html` with:

- Inline CSS
- Inline JavaScript
- No external stylesheet
- No external JavaScript bundle for the landing behavior
- A focused external iframe only for the hosted demo player

React source files remain in the repository, but the primary production landing surface is the standalone document.

---

## 8. End-to-end user journeys

### 8.1 Audit and report journey

1. Owner lands on the site.
2. Owner sees outcome-led positioning and a Google-link form.
3. Owner pastes a Google Maps, `maps.app.goo.gl`, or `share.google` URL.
4. Frontend clears any previous audit, report, Telegram URL, lead ID, and chat history.
5. A visible loader states that the audit usually takes about 30 seconds.
6. Loader progresses through:
   - Reading public profile
   - Checking ten public growth signals
   - Building score and next steps
7. The preview score changes to `…/100` during processing so the example score is not mistaken for a live result.
8. Worker validates the request.
9. Worker normalizes `share.google` if required.
10. Worker invokes Apify for one listing and up to twenty newest reviews.
11. Worker deterministically creates ten findings and a score.
12. Audit and business state are persisted.
13. Frontend displays the actual score and top three highest-priority non-OK findings.
14. Owner enters name, phone, and email.
15. Lead and Telegram session are persisted.
16. Complete ten-factor report unlocks on the website.
17. Telegram copy, report chat, and Fix my listing become available.

### 8.2 Website report conversation

1. Owner unlocks the report.
2. “Ask Setu about this report” appears beside the findings on desktop and before/above the long list on smaller layouts.
3. Owner selects a prompt chip or writes a question.
4. Browser sends public `leadId`, question, and recent conversation history.
5. Worker reloads the report from Convex; the browser is not trusted to supply findings.
6. OpenAI receives a grounded system prompt containing the saved business, score, and findings.
7. Response uses simple, practical language and does not invent private data.
8. Raw question and answer text are not stored in public observability; only lengths and run metadata are retained.

### 8.3 Fix my listing journey

1. Owner clicks **Fix my listing** after unlocking the report.
2. UI shows manager and specialist progress.
3. Worker checks for an existing plan by lead ID.
4. Existing tasks are returned when present; no new model calls occur.
5. Otherwise, manager ranks non-OK findings by severity, then weight.
6. Each gap is assigned to one specialist.
7. Specialists prepare concrete actions, ready-to-use assets when safe, and exact owner-input requests.
8. Tasks and memory are persisted with approval status `pending`.
9. UI presents solutions in priority order.
10. Owner approves or skips each solution.
11. Approval state persists and is returned on reload.
12. Nothing is published.

### 8.4 Telegram journey

1. Owner clicks the Telegram copy link.
2. URL opens `https://t.me/firstdsmbot?start=<leadId>`.
3. Hermes validates the payload.
4. Hermes fetches the saved report through the internal bearer-protected endpoint.
5. Hermes binds the Telegram user/chat to the lead; a lead already claimed by another Telegram user cannot be rebound.
6. Hermes sends the score, top gaps, complete breakdown, and owner-only-metrics disclosure.
7. Hermes offers the 30-day free trial in a concise consultative sequence.
8. On owner agreement, Hermes requests a hosted Dodo checkout from the internal API.
9. After payment state becomes paid/onboarding, Hermes begins collecting onboarding inputs one or two at a time.

### 8.5 Payment journey

1. Hermes requests checkout for a valid lead.
2. Worker loads trusted lead/contact context.
3. Worker creates a Dodo Checkout Session with a 30-day trial.
4. Dodo hosts payment collection.
5. Dodo sends a signed webhook to the Worker.
6. Worker verifies Standard Webhooks headers and signature.
7. Supported events resolve the public lead ID from metadata.
8. Payment is deduplicated by provider webhook ID.
9. Payment record is stored; Telegram state changes to onboarding.
10. Worker notifies Hermes through a secured webhook callback when configured.
11. Hermes sends the welcome message and begins onboarding.

---

## 9. Landing-page requirements

### 9.1 Required sections

1. Header/navigation
2. Outcome-led hero
3. Link-led audit form
4. Live/example audit console
5. Four-outcome section
6. Hosted product demo and source-code section
7. Dynamic audit result/report surface
8. Outcome-oriented service rows
9. Pricing
10. Three-step process
11. Trust/proof section
12. Privacy reassurance
13. FAQ
14. Footer CTA
15. Mobile sticky CTA

### 9.2 Header requirements

The navigation must provide:

- Outcomes
- Demo
- How it works
- Pricing
- Agent runs
- GitHub external link
- Primary “Check my business” CTA

External links must use:

```html
target="_blank" rel="noopener noreferrer"
```

### 9.3 Hero requirements

Required headline:

> Be the business more customers find, choose, and recommend.

Required input label:

> Paste your Google Maps or Google share link

Required placeholder:

```text
https://maps.app.goo.gl/…
```

Required helper text:

```text
Accepted: https://maps.app.goo.gl/… or https://share.google/…
```

The form must not advertise unsupported or ambiguous business-name examples even though the backend retains name-search resilience.

### 9.4 Long-running loader requirements

The loader must:

- Appear immediately after submission.
- State “Usually about 30 seconds.”
- Keep the overall estimate visible alongside the remaining-time estimate.
- Use a progress bar with `role="progressbar"` and valid ARIA values.
- Cap time-based progress below 100% until the server returns.
- Show all three stages.
- State that no refresh is needed.
- State that the report will open below on the same page.
- Scroll into view for audits initiated from the footer.
- Show `…/100` rather than the example score during the live check.
- On success: show 100%, all stages complete, and “Your report is ready.”
- On failure: stop the timer and show a retry-oriented message.
- Never leave a frozen or misleading countdown.

### 9.5 Outcome cards

Must show:

- More presence
- More revenue
- More customers
- Stronger word of mouth

Every feature section must connect mechanisms such as posts, photos, replies, and profile data to at least one owner outcome.

### 9.6 Trust language

- Never fabricate testimonials.
- Current example outcomes must be explicitly labeled illustrative, not customer endorsements.
- Include the independence disclosure: Setu is independent of Google.
- State that contact details stay private.
- State that public information is checked and owner authorization is required before protected actions.

### 9.7 Pricing requirements

Display:

- ₹999/month
- First 30 days free
- No card charged today only when factually supported
- Cancel anytime
- One clear plan

### 9.8 Demo requirements

The Demo section must include:

- `id="demo"` navigation anchor
- Recording duration: 4 minutes 38 seconds
- Explanation of what the walkthrough contains
- Original Jam link:
  - https://jam.dev/c/d7d161eb-1817-4c6e-bb27-c69a00587945
- Focused Cloudflare Stream iframe
- Accessible title: `Setu AI product demo`
- First-party play overlay with:
  - large centered play affordance
  - “Play the Setu AI demo”
  - duration
  - accessible label
- On click:
  - overlay hides
  - iframe switches to autoplay URL
  - iframe receives focus
- Captions, settings, picture-in-picture, and fullscreen permissions
- GitHub link in both the navigation and demo section
- Original Jam link retained as fallback if the focused player changes

### 9.9 Responsive behavior

- Desktop hero: two columns.
- Tablet/mobile hero: one column.
- Demo: two columns on wide screens, stacked on tablet/mobile.
- Demo links: stacked full-width on phones.
- Findings: three columns where space permits, one column on small screens.
- Report conversation: report + sticky adviser on desktop; one column with adviser surfaced early on smaller screens.
- Fix solutions: two columns on desktop, one column on smaller screens.
- Mobile sticky CTA remains visible without obscuring essential content.

---

## 10. Audit engine requirements

### 10.1 Accepted inputs

Public UI:

- Standard Google Maps URL
- `https://maps.app.goo.gl/...`
- `https://share.google/...`

Backend resilience:

- Human-readable business name
- Optional city

Validation:

- `query`: trimmed, minimum 2, maximum 1000 characters
- `city`: optional, trimmed, maximum 100 characters

### 10.2 `share.google` resolution

When hostname is `share.google`:

1. Follow up to six redirects manually.
2. Send browser-like user agent and `Accept-Language: en-IN`.
3. Ignore the initial `/share.google?q=<opaque-token>` intermediary.
4. Return the first later human-readable `q` parameter.
5. Treat a 30+ character URL-safe token as opaque.
6. If required, parse `<business> - Google Search` from the final HTML title.
7. If edge behavior still yields an opaque value, call an URL-expander fallback.
8. Follow nested consent `continue` URLs up to three levels.
9. Send the final human-readable name to the normal text-search path.
10. Never submit an opaque token to Apify as a business name.

### 10.3 Apify request

Provider actor:

```text
compass/crawler-google-places
```

Request behavior:

- Maximum one crawled place
- Scrape place detail page
- Maximum twenty reviews
- Newest reviews first
- English language
- Country code India
- Synchronous dataset-item response
- Provider timeout parameter: 90 seconds

URL input uses `startUrls`; text input uses `searchStringsArray` and an India location query.

### 10.4 Audit factors and scoring

Score formula:

```text
ok   = 100% of factor weight
warn = 50% of factor weight
bad  = 0% of factor weight
score = rounded sum of weighted factor contributions
```

Exactly ten findings are required.

| Factor | Key | Weight | Current deterministic thresholds |
|---|---:|---:|---|
| Primary category | `category` | 10 | `ok` if category exists; otherwise `bad` |
| Business description | `description` | 8 | `ok` ≥700 chars; `warn` ≥200; else `bad` |
| Photos | `photos` | 14 | `ok` ≥15; `warn` ≥6; else `bad` |
| Google Posts | `posts` | 12 | Current public source: `warn` if public updates exist; otherwise `bad`; owner post recency is not claimed |
| Reviews | `reviews` | 10 | `ok` ≥50 and rating ≥4.2; `warn` ≥10 and rating ≥4.0; else `bad` |
| Review responses | `responses` | 12 | `ok` ≥90% of sample; `warn` ≥50%; else `bad` |
| Business hours | `hours` | 8 | `ok` ≥7 day entries; `warn` >0; else `bad` |
| Services & menu | `services` | 8 | `warn` if some information exists; otherwise `bad`; completeness cannot be inferred publicly |
| Questions & answers | `qa` | 10 | `ok` when visible questions all answered; `warn` when some exist; otherwise `bad` |
| Name/address/phone/website | `nap` | 8 | `ok` address+phone+website; `warn` address+phone; else `bad` |

### 10.5 Finding contract

Every finding includes:

```ts
{
  factor: string;
  label: string;
  weight: number;
  status: "ok" | "warn" | "bad";
  finding: string;
  fix: string;
  impact: string;
}
```

### 10.6 Issue ranking

- Exclude `ok` findings.
- Sort `bad` before `warn`.
- Within the same severity, sort by descending weight.
- Use the first three for the teaser.

### 10.7 Audit failure behavior

- Malformed input: HTTP 400.
- Provider or resolution failure: generic HTTP 502 response.
- Never expose provider tokens or raw sensitive error details to the browser.
- Persist a failed observability trace with sanitized error metadata.
- UI must stop the loader and offer retry.

---

## 11. Lead capture and complete report

### 11.1 Required fields

- Name: 2–100 trimmed characters
- Phone: E.164 format, `+` followed by 8–15 digits
- Email: valid email, maximum 200 characters
- Audit token: 8–100 characters

### 11.2 Persistence behavior

On valid submission:

- Resolve audit by public audit ID.
- Create a new public lead ID.
- Associate lead with business and audit.
- Copy audit score to lead.
- Initialize Telegram state as `report`.
- Return the lead ID and deep link.

### 11.3 Report UI

After contact capture:

- Hide/remove the lead gate.
- Show all ten findings.
- Sort non-OK findings first.
- Show status, evidence, and concrete next step.
- Keep the score and business identity visible.
- Show:
  - Fix my listing
  - Send full report on Telegram
  - Ask Setu about this report

### 11.4 Stale-state prevention

At the beginning of every new audit:

- Clear prior audit object.
- Clear `telegramUrl`.
- Clear `leadId`.
- Clear chat history.
- Hide and clear prior full report.
- Reset report gate.
- Require a fresh lead before exposing a new Telegram link.

---

## 12. Website report adviser

### 12.1 Request contract

```json
{
  "leadId": "lead_<public-id>",
  "question": "What should I fix first?",
  "history": [
    { "role": "user", "content": "..." },
    { "role": "assistant", "content": "..." }
  ]
}
```

Validation:

- Valid `lead_` public ID
- Question length 2–1200
- Last eight valid user/assistant turns only
- Each historical message truncated to 1200 characters

### 12.2 Grounding requirements

The server must load:

- Business name
- Category
- Score
- All saved findings
- Evidence
- Recommended actions
- Outcome/impact labels

The model must:

- Discuss only this report.
- Say when the report cannot answer something.
- Never invent private metrics or guarantees.
- Give short, prioritized, actionable answers.
- Use respectful plain English.

### 12.3 Default model behavior

- Default configured model fallback: `gpt-4.1-mini`
- Temperature: 0.25
- Maximum output tokens: 450

### 12.4 Suggested questions

- What comes first?
- Give me a simple 30-day action plan.
- Which finding could help me win more customers?

---

## 13. Fix my listing manager and specialist crew

### 13.1 Trigger and idempotence

Input:

```json
{ "leadId": "lead_<public-id>" }
```

- Validate public lead ID.
- Query existing tasks first.
- If tasks exist, return them with current approval state and `reused: true`.
- Do not call OpenAI again for an existing plan.

### 13.2 Manager behavior

- Load the exact saved report.
- Ignore `ok` findings.
- Sort by severity, then descending weight.
- Assign one specialist per gap.
- Mark every task as requiring approval.

### 13.3 Specialist routing

| Finding pattern | Specialist |
|---|---|
| Review response/reply coverage | `review_response` |
| Review volume/request process | `review_generation` |
| Post/update activity | `post_writing` |
| Category, description, photos, hours, services, Q&A, contact facts | `owner_prompt` |

### 13.4 Solution contract

```ts
{
  factor: string;
  label: string;
  specialist: "post_writing" | "review_response" | "review_generation" | "owner_prompt";
  title: string;
  action: string;
  readyToUse: string;
  ownerInput: string;
  notes: string;
  approval: { required: true; status: "pending" };
}
```

### 13.5 Output quality rules

- `action`: clear improvement and why it matters.
- `readyToUse`: complete usable copy or complete checklist; otherwise empty.
- `ownerInput`: exact fact or asset required; otherwise empty.
- Never display placeholder values including:
  - draft
  - copy
  - text
  - checklist
  - template
  - n/a
  - none
- Minimum accepted generated lengths:
  - `readyToUse`: 20 characters
  - `ownerInput`: 12 characters
- Low temperature: 0.2
- Structured JSON response required.
- Current specialist maximum: 1200 model output tokens per batch.

### 13.6 Approval behavior

Input:

```json
{
  "leadId": "lead_<public-id>",
  "factor": "photos",
  "status": "approved|rejected"
}
```

- Find the task by lead and factor.
- Persist `approval.required = true`.
- Persist owner decision.
- Set `approval.by = "owner-web"`.
- UI changes status to Approved or Skipped.
- Remove action controls after the decision.
- Approval creates an observability run.

### 13.7 Three-layer memory

Persist:

- **Task:** latest plan and task count
- **History:** timestamped plan creation and factors
- **Policy:** approval required, no fabricated reviews, negative reviews escalate, auto-publish false

### 13.8 Future publishing requirements

Before any real Google write:

- Owner-authorized connection exists.
- Task is approved.
- Business facts are complete.
- Provider call is logged.
- Provider confirmation is persisted.
- Failure does not change task to published.
- Negative review replies require human confirmation even when other actions are auto-approved.

---

## 14. Telegram and Hermes requirements

### 14.1 Bot identity

```text
@firstdsmbot
```

### 14.2 Deep-link format

```text
https://t.me/firstdsmbot?start=<leadId>
```

### 14.3 Payload validation

- Must start with `lead_`.
- Only letters, digits, underscores, and hyphens are allowed by the Hermes flow.
- Invalid or missing reports receive a concise retry message.

### 14.4 Telegram report content

- Business name and score
- Top three non-OK findings ranked by severity/weight
- Concrete fix per top finding
- Remaining ten-factor breakdown
- Owner-only metrics disclosure
- Soft CTA into the service offer

### 14.5 Telegram state machine

```text
report
  → selling
  → checkout
  → paid
  → onboarding
  → complete
```

Current Convex state union includes all states above.

### 14.6 Consultative sale

Keep the happy path to roughly 4–6 concise messages:

1. Reflect the biggest report issue.
2. Explain the desired owner outcome.
3. Present ₹999/month after a 30-day trial.
4. Address one objection honestly.
5. On agreement, request and send the actual hosted checkout URL.

If checkout creation fails:

- Retry once.
- Do not invent or reuse a URL.
- State that the secure checkout could not be created.
- Do not imply that the trial started.

### 14.7 Always-on requirement

The Telegram gateway must run on an always-on Linux host.

Target migration:

- Oracle Cloud Always Free
- Ubuntu 24.04
- Ampere A1, 1 OCPU, 6 GB RAM
- Hermes systemd user service
- `loginctl enable-linger` enabled
- No local-laptop dependency

Migration is not complete until:

- Text reply succeeds after laptop shutdown.
- `/start <leadId>` succeeds.
- Voice transcription succeeds.
- Checkout succeeds.
- Payment-triggered onboarding succeeds.
- Gateway survives SSH logout and VM reboot.

The laptop gateway must remain running until the cloud gateway passes all checks, then be stopped to avoid two pollers using the same Telegram token.

---

## 15. Voice transcription

### 15.1 Provider

- ElevenLabs
- Model: `scribe_v2`
- Server-side key only

Recommended configuration:

```yaml
stt:
  enabled: true
  provider: elevenlabs
  elevenlabs:
    model_id: scribe_v2
    tag_audio_events: false
    diarize: false
```

### 15.2 Voice behavior

- Telegram audio is downloaded by the gateway.
- Shared transcription layer transcribes it.
- Transcript enters the same report-aware conversation as text.
- Audio must not create a separate ungrounded assistant context.
- Failed transcription must produce a clear retry request.

### 15.3 Verification

- Provider-level transcription succeeds.
- Gateway enrichment path includes the transcript.
- Real Telegram voice note succeeds.
- Cloud gateway repeats the same checks after migration.

### 15.4 Credential rule

A credential pasted into chat or a transcript must be considered exposed and rotated after the demo.

---

## 16. Dodo payments

### 16.1 Checkout payload

Required fields:

- Product cart with one recurring Setu product
- Trial period: 30 days
- Trusted customer name, email, and phone from Convex
- Country: IN
- Currency: INR
- Payment methods: UPI Collect, credit, debit
- Return URL: `/?checkout=success`
- Cancel URL: `/?checkout=cancelled#pricing`
- Metadata: public `lead_id`

### 16.2 Environments

- `test`: current deployed configuration
- `live`: future, requires an authorized live Dodo credential

Do not use a test credential against live and do not claim live revenue from test mode.

### 16.3 Webhook security

Required headers:

- `webhook-id`
- `webhook-timestamp`
- `webhook-signature`

Verification uses the Standard Webhooks library and raw request body.

Invalid signatures:

- Return HTTP 401.
- Persist an error trace.
- Do not alter payment or onboarding state.

### 16.4 Supported lifecycle events

Current processing recognizes:

- `subscription.active`
- `subscription.renewed`
- `payment.succeeded`

### 16.5 Idempotence

- Use `providerEventId`/`webhook-id` as the deduplication key.
- A duplicate event must not create another payment or onboarding callback.
- First accepted paid event moves Telegram state to onboarding.

### 16.6 Outstanding payment proof

Before declaring payment complete for production:

- Complete a genuine test checkout.
- Capture a genuinely signed successful webhook.
- Verify one payment record.
- Replay the same event and verify duplicate suppression.
- Verify Telegram onboarding delivery.
- Repeat in live mode only after live credentials are authorized.

---

## 17. Onboarding

After a verified paid/trial event, send:

> You’re in — welcome to Setu AI! Your first 30 days are on us.

Collect one or two items at a time:

- 3–5 representative photos
- Primary category
- Services and prices where appropriate
- Regular and holiday hours
- Permission to prepare review replies
- Review-request campaign preference
- Business description inputs
- Website or booking link
- FAQs customers commonly ask

Rules:

- Never request passwords.
- Store inputs against the business.
- Route owner assets back to the relevant specialist.
- Do not publish before explicit approval and authorized access.

---

## 18. Observability requirements

### 18.1 Run schema

Every run requires:

- Public run ID
- Task/workflow name
- Manager agent
- Channel
- Status
- Start and end timestamps
- Duration
- Privacy-safe input
- Privacy-safe output
- Optional sanitized error
- Optional provider-reported tokens
- Optional cost
- Ordered steps

Every step requires:

- Agent
- Human-readable action name
- Status
- Start and end timestamps
- Input where safe
- Output where safe
- Error where applicable

### 18.2 Instrumented workflows

- Google profile audit
- Lead capture
- Telegram report retrieval
- Report conversation
- Fix my listing
- Fix-plan approval
- Checkout creation
- Payment webhook

Future:

- Owner-input delivery
- Google publishing
- Review-reply publishing
- Before/after reporting
- Lead-generation agent

### 18.3 Summary-stat formulas

For the loaded run list:

- `total = runs.length`
- `successRate = successful runs / total`, rounded to a whole percentage
- `averageRuntime = average durationMs`
- `roles = unique run.agent + every step.agent`
- `workflows = unique run.task`
- `tokens = sum of reported run.tokens`

Empty history must show numeric zero values, never `NaN` or blank metrics.

### 18.4 Trace UI

Required:

- Summary band above history
- Recent run list
- Run selection
- Status, task, run ID
- Run input and output
- Ordered steps
- Step duration and status
- Expanded step input/output
- Failure traces retained

Required restoration:

- Search across task/input/output
- Manager-agent filter
- Clear selected-state styling
- Explicit note that public run data is a loaded window

### 18.5 Privacy boundary

Never persist or display:

- API keys
- Authorization headers
- Dodo checkout secrets
- Raw webhook secrets
- Full lead contact details
- Google cookies or auth material
- Raw private conversations

Allowed where useful:

- Public business name
- Public query
- Public lead ID
- Score
- Finding/factor names
- Sanitized event ID
- Counts, lengths, statuses, durations

### 18.6 Public-access review

The observability page is currently publicly accessible. Before real customer use, add an explicit privacy and access-control review. Prefer an authenticated judge/operator mode if traces could contain identifiable customer information.

---

## 19. Data model

### 19.1 Businesses

```ts
{
  publicId: string;
  name: string;
  mapsUrl?: string;
  placeId?: string;
  category?: string;
  city?: string;
  ownerName?: string;
  phone?: string;
  email?: string;
  createdAt: number;
}
```

### 19.2 Audits

```ts
{
  publicId: string;
  businessId: Id<"businesses">;
  score: number;
  findings: Finding[10];
  source: "apify";
  sourceSnapshot?: unknown;
  createdAt: number;
}
```

### 19.3 Leads

```ts
{
  publicId: string;
  businessId: Id<"businesses">;
  auditId: Id<"audits">;
  name: string;
  phone: string;
  email: string;
  score: number;
  channel: "telegram";
  createdAt: number;
}
```

### 19.4 Telegram sessions

```ts
{
  leadId: Id<"leads">;
  tgUserId?: string;
  chatId?: string;
  state: "report" | "selling" | "checkout" | "paid" | "onboarding" | "complete";
  updatedAt: number;
}
```

### 19.5 Payments

```ts
{
  leadId: Id<"leads">;
  dodoRef: string;
  providerEventId?: string;
  status: string;
  plan: "999-mo-1free";
  createdAt: number;
  updatedAt: number;
}
```

### 19.6 Inputs

```ts
{
  businessId: Id<"businesses">;
  type: string;
  value: unknown;
  createdAt: number;
}
```

### 19.7 Tasks

```ts
{
  publicId: string;
  leadId: Id<"leads">;
  businessId: Id<"businesses">;
  auditId: Id<"audits">;
  type: string;
  status: "done" | "failed" | "needs_input";
  assignedAgent: string;
  input: unknown;
  output: unknown;
  approval: {
    required: boolean;
    status: "pending" | "approved" | "rejected";
    by?: string;
  };
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}
```

### 19.8 Memory

```ts
{
  businessId: Id<"businesses">;
  layer: "task" | "history" | "policy";
  key: string;
  value: unknown;
  updatedAt: number;
}
```

### 19.9 Runs

```ts
{
  publicId?: string;
  task?: string;
  agent: string;
  channel?: string;
  status?: string;
  input?: unknown;
  output?: unknown;
  error?: string;
  steps?: TraceStep[];
  tokens?: number;
  costUsd?: number;
  startedAt: number;
  endedAt?: number;
}
```

### 19.10 Future data tables

The complete autonomous-publishing product should introduce explicit tables for:

- Posts
- Review replies
- Owner prompts/messages
- Reports/before-after snapshots
- Google authorization metadata
- Publishing receipts
- Outreach/lead-generation campaigns

Do not overload generic tasks with provider secrets or long-term publishing receipts.

---

## 20. API contracts

### 20.1 Health

```http
GET /api/health
```

Success:

```json
{ "ok": true, "service": "setu-ai" }
```

### 20.2 Audit

```http
POST /api/audit
Content-Type: application/json
```

Request:

```json
{ "query": "https://share.google/...", "city": "optional" }
```

Success:

```json
{
  "score": 36,
  "biz": "Business name",
  "category": "Category",
  "source": "apify",
  "findings": ["exactly 10 finding objects"],
  "auditToken": "audit_...",
  "placeId": "optional — present only when Google Places API enrichment matched"
}
```

Errors:

- 400 invalid request
- 502 provider/audit failure with generic public copy

### 20.3 Lead capture

```http
POST /api/leads
```

Request:

```json
{
  "auditToken": "audit_...",
  "name": "Owner name",
  "phone": "+919999999999",
  "email": "owner@example.com"
}
```

Success:

```json
{
  "leadId": "lead_...",
  "telegramUrl": "https://t.me/firstdsmbot?start=lead_..."
}
```

### 20.4 Report chat

```http
POST /api/report-chat
```

Success:

```json
{ "answer": "Grounded answer" }
```

Errors:

- 400 invalid lead/question
- 404 report not found
- 503 model not configured
- 502 model/provider failure

### 20.5 Fix plan

```http
POST /api/fix-plan
```

Request:

```json
{ "leadId": "lead_..." }
```

Success includes:

- `plan`
- `solutions`
- `tokens` for new generation
- `specialists` for new generation
- `approvalRequired: true`
- `reused: boolean`

### 20.6 Fix approval

```http
POST /api/fix-plan/approval
```

Request:

```json
{
  "leadId": "lead_...",
  "factor": "photos",
  "status": "approved"
}
```

Success:

```json
{
  "publicId": "task_...",
  "factor": "photos",
  "status": "approved"
}
```

### 20.7 Observability

```http
GET /api/observability/runs?limit=200
```

- Default limit: 100
- Maximum limit: 200
- Newest first

### 20.8 Internal report retrieval

```http
GET /api/internal/leads/:leadId/report
Authorization: Bearer <SETU_INTERNAL_API_TOKEN>
```

### 20.9 Internal Telegram binding

```http
POST /api/internal/leads/:leadId/telegram
Authorization: Bearer <SETU_INTERNAL_API_TOKEN>
```

Request:

```json
{ "tgUserId": "...", "chatId": "..." }
```

### 20.10 Internal checkout

```http
POST /api/internal/leads/:leadId/checkout
Authorization: Bearer <SETU_INTERNAL_API_TOKEN>
```

Success:

```json
{
  "sessionId": "...",
  "checkoutUrl": "https://..."
}
```

### 20.11 Dodo webhook

```http
POST /api/webhooks/dodo
```

- Raw body required for signature verification.
- Standard Webhooks headers required.
- Success: `{ "received": true }`
- Invalid signature: HTTP 401.

---

## 21. Integration and configuration requirements

### 21.1 Cloudflare Worker bindings/secrets

Required:

- `APIFY_API_TOKEN`
- `CONVEX_URL`
- `DODO_PAYMENTS_API_KEY`
- `DODO_PAYMENTS_WEBHOOK_KEY`
- `DODO_PRODUCT_ID`
- `SETU_INTERNAL_API_TOKEN`
- `OPENAI_API_KEY`

Optional/configurable:

- `GOOGLE_PLACES_API_KEY` — enables best-effort `place_id`/core-field enrichment; audit behaves exactly as before when unset
- `DODO_MODE` — current value `test`
- `TELEGRAM_BOT_USERNAME` — current value `firstdsmbot`
- `HERMES_WEBHOOK_URL`
- `HERMES_WEBHOOK_SECRET`
- `OPENAI_CHAT_MODEL`

### 21.2 Hermes server credentials

Required for the full Telegram flow:

- Telegram bot token
- OpenAI/OpenRouter model credential as configured
- ElevenLabs key
- Setu internal API base URL and bearer token
- Webhook secret if receiving payment callbacks

### 21.3 Secret management

- Secrets never enter source control.
- `.env`, `.env.local`, `.dev.vars`, `.wrangler`, and build output remain ignored.
- Server secret files should use restrictive permissions.
- Public GitHub scans must reveal no potential credential patterns.
- Rotate any credential exposed in chat or screenshots.

---

## 22. Security, privacy, and abuse prevention

### 22.1 Input security

- Validate every public request.
- Validate `leadId` and factor formats before database access.
- Limit user-generated string sizes.
- Escape every API-sourced string before inserting HTML.
- Do not render raw provider HTML.

### 22.2 Internal APIs

- Require bearer token.
- Return 401 for missing/incorrect token.
- Do not expose the token to browser JavaScript.
- Consider token rotation and separate staging/production tokens.

### 22.3 Webhook security

- Verify raw body and all Standard Webhooks headers.
- Reject invalid signatures.
- Deduplicate event IDs.
- Do not trust lead ID from an unsigned payload.

### 22.4 Lead privacy

- Public observability must not contain full name, phone, or email.
- Website report access currently relies on unguessable public IDs; add stronger authenticated access before handling high-sensitivity customers.
- Define retention and deletion policies before general availability.

### 22.5 Model safety

- Report chat: saved-report grounding only.
- Fix crew: saved evidence and owner facts only.
- Low temperature for factual tasks.
- Structured JSON for specialist outputs.
- Defensive placeholder filtering.
- Human escalation for negative reviews.

### 22.6 Google authorization

- Never request passwords.
- Use an official owner-authorized connection flow.
- Store tokens encrypted.
- Restrict scopes to required actions.
- Allow revocation.
- Record publishing receipts without exposing access tokens.

---

## 23. Accessibility requirements

- Visible labels for every input.
- Strong `:focus-visible` styles.
- Minimum practical 44px touch targets for primary actions.
- `aria-live="polite"` for asynchronous report and fix-plan status.
- Progress bar ARIA label and values.
- Accessible iframe title.
- Accessible play-button label.
- Logical heading hierarchy.
- Keyboard-operable FAQ, links, forms, chat, approval buttons, and demo playback.
- AA-oriented contrast.
- No color-only status communication.
- Respect `prefers-reduced-motion`.
- Essential content remains visible when animation or observers fail.

---

## 24. Performance and reliability requirements

### 24.1 Audit performance

- Expected public audit: approximately 20–40 seconds.
- UI expectation: about 30 seconds.
- Apify provider timeout: 90 seconds.
- Frontend progress is an estimate and must not reach 100% before completion.

### 24.2 Failure isolation

- Audit provider failure must not corrupt an existing report.
- Chat failure must not remove the report.
- Fix-plan failure must not change approval state.
- Dodo failure must not imply checkout creation.
- Payment callback failure must not undo persisted payment status.
- Observability failure should not block core customer responses where safely avoidable.

### 24.3 Idempotence

Required for:

- Fix-plan generation per lead
- Payment webhook events
- Future publishing actions
- Future owner-message sends

### 24.4 Browser caching

After deployment:

- Verify the delivered HTML contains the new feature.
- If a stale asset appears, request `/index.html?v=<commit-or-version>` or use no-cache before diagnosing the deployment as failed.

---

## 25. Design system

### 25.1 Colors

- Ink: `#111827`
- Warm paper: `#FBFAF7`
- White cards
- Hairline border: `#ECEAE3`
- Emerald: `#0E7C5B`
- Emerald dark: `#095E45`
- Amber: `#F59E0B`, reserved for score/positive emphasis
- Coral: `#EF5A4B`, reserved for needs-attention states

### 25.2 Visual rules

- Humanist sans typography
- Large, assured headlines
- Generous whitespace
- 14–20px rounded corners
- Restrained shadows
- Restrained motion
- One primary accent hierarchy
- Avoid agency-dashboard visual language on the owner-facing surface

---

## 26. Testing and verification

### 26.1 Development method

Behavior changes follow test-driven development:

1. Add a failing behavior test.
2. Run it and confirm the intended failure.
3. Implement minimal behavior.
4. Run targeted test.
5. Run complete suite.
6. Build production assets.
7. Browser-smoke-test local behavior.
8. Deploy.
9. Browser-smoke-test production.
10. Commit and push the same revision.

### 26.2 Current automated suites

- Landing artifact requirements
- Legacy React behavior
- Deterministic audit scoring
- Audit request and trace behavior
- Apify input and share-link resolution
- Report chat grounding
- Fix-plan routing, output safety, and placeholder filtering
- Dodo checkout payload and response handling

Current verified result:

```text
8 test files
32 tests passing
```

### 26.3 Required audit tests

- Correct factor count
- Deterministic score
- Issue ranking
- Normal Maps URL
- Text search resilience
- Readable share redirect
- Opaque query title fallback
- Consent/expander nested continuation
- Exact production share-link smoke test

### 26.4 Required report tests

- Valid contact capture
- Invalid phone/email rejection
- Complete ten-factor website report
- Latest audit clears stale Telegram state
- Report chat reloads trusted report
- Report chat rejects invalid ID/question
- Chat prompt forbids invented facts

### 26.5 Required fix tests

- Different audits produce different plans
- OK findings are ignored
- Correct specialist routing
- Placeholder words are filtered
- Existing plan is reused
- Approval persists
- No external publishing occurs

### 26.6 Required payment tests

- 30-day trial payload
- INR and India billing
- Hosted checkout URL required
- Invalid webhook rejected
- Genuine signed event accepted
- Duplicate event suppressed
- Paid state moves Telegram to onboarding
- Hermes welcome delivery succeeds

### 26.7 Required production smoke sequence

1. Health endpoint returns 200.
2. Exact share link audits successfully.
3. Score and ten findings appear.
4. Loader explains the wait.
5. Lead capture unlocks all findings.
6. Website chat gives a grounded answer.
7. Fix my listing creates/reuses tasks.
8. Approve one solution and reload state.
9. Telegram deep link retrieves the correct report.
10. Telegram voice note is transcribed.
11. Test checkout is created.
12. Invalid webhook returns 401.
13. Genuine signed webhook is reconciled.
14. Observability shows every workflow and ordered steps.
15. Demo play overlay starts the focused player.
16. GitHub link opens the public repository.

---

## 27. Deployment and operations

### 27.1 Application deployment

Canonical command:

```bash
npm test
npm run build
npx wrangler deploy
```

Production health:

```text
GET /api/health → {"ok":true,"service":"setu-ai"}
```

### 27.2 Convex deployment

- Schema/functions must synchronize before Worker code that calls them is deployed.
- Generated Convex types must remain consistent with source functions.
- Schema changes require test and migration review.

### 27.3 GitHub

Repository:

```text
https://github.com/dharmeshmanglaniiitr-ship-it/setu-ai
```

Requirements:

- `main` is the default branch.
- Local and remote SHA must match after release.
- No secret files are tracked.
- Commit messages follow `type: concise subject`.

### 27.4 Hermes gateway operations

Current Mac commands:

```bash
hermes gateway status
hermes gateway restart
hermes status --all
hermes doctor
```

Target Linux commands:

```bash
sudo loginctl enable-linger "$USER"
hermes gateway install
hermes gateway start
hermes gateway status
```

Do not run laptop and cloud Telegram pollers simultaneously after cutover.

### 27.5 Monitoring

- Check Worker health.
- Check gateway heartbeat.
- Check observability error runs.
- Check Dodo webhook failures.
- Check Apify provider failures.
- Check Telegram delivery errors.
- Check model-provider errors and token use.

---

## 28. Known gaps and next priorities

### P0 operational completion

1. Provision Oracle Always Free VM.
2. Install and migrate Hermes gateway.
3. Reconfigure machine-specific paths.
4. Verify text, deep link, voice, and checkout.
5. Establish stable public HTTPS ingress for payment-to-Hermes callback or replace it with a cloud-native delivery mechanism.
6. Stop Mac gateway only after cloud verification.
7. Complete genuine signed Dodo test-payment lifecycle.

### P1 product completion

1. Owner-authorized Google connection.
2. Explicit publishing-service abstraction.
3. Post draft → approve → publish → receipt.
4. Review reply draft → human review for negative → approve → publish.
5. Owner-prompt outbound queue and captured responses.
6. Before/after reporting specialist.
7. Search and manager filters restored to the observability page.
8. Public observability authentication/privacy review.

### P2 growth

1. WhatsApp channel.
2. Lead-generation agent.
3. Review link and QR generation.
4. Multi-business owner accounts.
5. Recurring weekly task scheduling.
6. Performance metrics after owner-authorized access.
7. Subscription self-service and cancellation UX.

---

## 29. Explicit non-goals for the current release

- Fabricating Google performance metrics
- Claiming guaranteed ranking improvement
- Publishing without owner authorization
- Requesting Google passwords
- Generating fake reviews
- Incentivizing positive reviews
- Treating Telegram as the only place the report can be viewed
- Building an agency back-office product as the primary customer surface
- Claiming Dodo live revenue while configured in test mode
- Claiming the Telegram gateway is laptop-independent before cloud cutover

---

## 30. Product copy inventory

### Primary headline

```text
Be the business more customers find, choose, and recommend.
```

### Audit label

```text
Paste your Google Maps or Google share link
```

### Audit action

```text
Check my business
```

### Loader

```text
Usually about 30 seconds
No need to refresh—your report will open directly below this box.
Your score, top findings, and clear next steps will appear below on this page.
```

### Report actions

```text
Fix my listing
Send my full report on Telegram
Ask Setu about this report
```

### Fix-plan safety

```text
Nothing has been published or changed. Every external update stays pending until you approve it and connect owner-authorised access.
```

### Demo

```text
See Setu AI in action.
Play the Setu AI demo
Open demo in Jam
View code on GitHub
```

### Outcome line

```text
More presence. More customers. More growth.
```

---

## 31. Glossary

- **Audit token:** Public, unguessable audit ID returned after audit persistence.
- **Lead ID:** Public, unguessable ID tying contact capture, report, Telegram, checkout, and tasks together.
- **Finding:** One deterministic result for a public-profile factor.
- **Fix plan:** Prioritized set of non-OK findings routed to specialists.
- **Solution:** Specialist-prepared action, ready-to-use asset, and/or owner-input request.
- **Approval:** Owner decision to approve or reject a prepared solution; not a publishing confirmation.
- **Owner-authorized access:** A secure Google connection granting permitted profile actions without passwords.
- **Run:** One manager-level workflow trace.
- **Step:** One ordered specialist/action record inside a run.
- **Public metrics:** Information visible without owner login.
- **Owner-only metrics:** Calls, clicks, direction requests, and other protected Google performance data.
- **L3 observability:** Persistent selectable run history with ordered agent inputs, outputs, statuses, and durations.

---

## 32. Release-definition checklist

A Setu AI release is complete only when all applicable boxes are satisfied:

- [ ] Customer copy follows owner-first language rules.
- [ ] Google-link form is truthful.
- [ ] Score remains deterministic.
- [ ] Public evidence is not overstated.
- [ ] Complete report unlocks on the website.
- [ ] Telegram remains optional for report access.
- [ ] Stale audit/lead/Telegram state is cleared.
- [ ] Report chat is grounded in the selected saved report.
- [ ] Fix plan produces concrete solutions, not repeated diagnosis.
- [ ] Placeholder generated text is filtered.
- [ ] Approval controls persist.
- [ ] No publishing is implied without owner-authorized access.
- [ ] Sensitive data is absent from observability.
- [ ] Summary stats render above run history.
- [ ] Demo and GitHub links work.
- [ ] Inline JavaScript syntax check passes.
- [ ] Automated tests pass.
- [ ] Production build passes.
- [ ] Production smoke test passes.
- [ ] GitHub local and remote SHAs match.
- [ ] Any remaining dependency or unverified lifecycle is stated explicitly.

---

## 33. Canonical references

- Production: https://setu-ai-worker.dharmesh-manglani-iitr.workers.dev/
- Observatory: https://setu-ai-worker.dharmesh-manglani-iitr.workers.dev/observability
- Demo recording: https://jam.dev/c/d7d161eb-1817-4c6e-bb27-c69a00587945
- Source: https://github.com/dharmeshmanglaniiitr-ship-it/setu-ai
- Hermes docs: https://hermes-agent.nousresearch.com/docs/
- Oracle Free Tier: https://www.oracle.com/cloud/free/

---

**End of product requirements.**
