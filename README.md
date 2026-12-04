# OASIS AI — Office Intelligence Workspace

A browser-based first version for Oasis Security and Placement Services.

## Included in this prototype
- Dashboard overview for saved day book entries, client records and document references.
- Post Studio with branded square SVG artwork download, caption copying and a local 7 PM post reminder entry.
- Smart Day Book with date/type fields, browser speech-to-text where supported, searchable notes, attachment filename reference, and a Cash & Bank ledger for money received, money paid, transfers, opening balances, cash in hand and bank balance.
- Client register for contact details, staffing requirements, status and follow-up dates.
- Office Data Center document index.
- Workspace-wide Oasis Assistant panel with text commands, browser speech input and spoken responses where supported. It can navigate modules, search saved records, add a Day Book note and read a local workspace summary.
- Oasis AI Search: keyword search across the locally saved records.

## Run locally
Open `index.html` in a modern browser, or serve the repository with a static web server. Speech recognition generally requires HTTPS or localhost and browser microphone permission.

## Important limitations — do not store real confidential data yet
This is a **local browser prototype**, not a production AI or cloud office system. Data is stored in browser localStorage on the current device and browser only. It does not sync between devices, provide user accounts, encryption at rest, access roles, audit logs or server backups. Clearing browser data can erase records. Files selected in the prototype are not uploaded; only filenames are indexed. Day Book photos are not OCR processed. The search module is keyword search, not a connected LLM. The assistant is currently a local command router, not a connected generative AI agent; it cannot safely control Android or external apps, send messages, make calls, publish posts or perform actions outside the workspace. The 7 PM feature saves a reminder record only; it does not schedule a notification or publish to social media.

Before using real client, candidate, employee, identity, financial or confidential company information, implement and test:
- Authentication, role-based authorization and secure sessions.
- A private server-side database with encryption, backups and retention controls.
- Private object storage, malware scanning, document OCR and human verification.
- Audit logging, export/deletion controls and privacy/legal review.
- A protected AI backend with access checks and no public exposure of secrets, plus a reviewed action-permission layer before enabling broader app control.
- Approved social-media integrations and a reliable scheduler for publishing.

Never put API keys, passwords or private client files in this public GitHub repository.
