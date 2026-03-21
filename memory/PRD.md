# ClientFlow - Agency CRM & Contract Management

## Problem Statement
Internal web application for an agency (10 team members) to automate client onboarding, contract generation, e-signature tracking, live status monitoring, and Stripe payment integration.

## Architecture
- **Frontend**: React + Tailwind CSS + Shadcn UI
- **Backend**: FastAPI (Python)
- **Database**: Supabase (PostgreSQL)
- **Payments**: Stripe (via emergentintegrations)
- **Auth**: JWT-based team authentication

## Database Schema (Supabase)
- `team_users` - Team member accounts
- `clients` - Client records (CRM)
- `contracts` - Auto-generated contracts with signing tokens
- `signatures` - E-signature data (typed/drawn)
- `contract_status_events` - Status change tracking
- `payment_transactions` - Stripe payment records
- `notifications` - In-app notification center
- `activity_logs` - Full audit trail

## What's Been Implemented (March 2026)
- [x] JWT Auth (register/login/me)
- [x] Client CRM (CRUD with search/filter/sort)
- [x] Auto contract generation with dynamic templates
- [x] E-signature system (draw on canvas, type)
- [x] Public signing links with unique tokens
- [x] Contract status tracking (draft > sent > viewed > signed)
- [x] Stripe payment integration (checkout sessions, status polling)
- [x] In-app notification center (bell icon, mark read)
- [x] Dashboard with metrics (clients, contracts, revenue)
- [x] Activity logging throughout all actions
- [x] Responsive sidebar layout

## Prioritized Backlog
### P0 (Critical)
- None remaining for MVP

### P1 (High)
- Email notifications (SendGrid/Resend integration)
- PDF export of signed contracts
- Supabase Realtime subscriptions for live status updates
- File upload signature option
- Role-based access (admin vs team member)

### P2 (Medium)
- Client search with advanced filters
- Bulk contract generation
- Payment recurring/subscription support
- Contract template editor (custom templates)
- Team member management UI

### P3 (Low - SaaS Conversion)
- Multi-tenant architecture
- Custom branding per agency
- API keys for external integrations
- Analytics dashboard with charts
- Webhook configuration UI
