# CivicTrack — From Complaint to Closure

**A citizen-first grievance tracking and follow-up platform.**

[Live Demo](https://civictrack-self.vercel.app) · [GitHub Repository](https://github.com/yashsodha1210-pixel/civictrack)

---

## 1. About the Project

CivicTrack is a citizen-focused digital workspace designed to help people organize, document, and follow up on complaints submitted to government departments and other authorities.

Citizens often struggle to remember complaint reference numbers, maintain evidence, track responses, and follow up on unresolved issues.

CivicTrack brings these activities together in one organized workspace.

Its goal is simple:

**From Complaint to Closure.**

CivicTrack is a personal complaint management and tracking platform, not an official government complaint portal.

## 2. Problem Statement

Citizens frequently encounter challenges such as:

- Losing complaint reference numbers.
- Forgetting submission dates and follow-up deadlines.
- Managing complaint documents and evidence across multiple locations.
- Finding it difficult to maintain a record of authority responses.
- Having no convenient personal overview of unresolved complaints.
- Preparing organized complaint documents for official submission.

CivicTrack addresses these challenges through a centralized citizen workspace.

## 3. Key Features

### Dashboard and Overview
- Personalized citizen dashboard.
- Total, open, in-progress and resolved complaint statistics.
- Complaint analytics and category summaries.
- Recent complaint activity.
- Follow-up reminders and due counts.

### Complaint Management
- Create and maintain complaint records.
- Record department, category and description.
- Store complaint reference numbers.
- Record submission dates and official portal links.
- Search and filter complaint records.
- Update complaint statuses.

### Evidence Vault
- Upload supporting documents and images.
- Support for PDF, JPG, PNG and WebP files.
- Private evidence storage.
- View and manage uploaded evidence.
- Organize evidence by complaint.

### Follow-up Planner
- Create follow-up tasks.
- Set due dates and reminders within the workspace.
- Edit, complete and reopen tasks.
- Track overdue follow-ups.
- Filter and manage follow-up activities.

### Timeline and History
- Maintain a chronological complaint history.
- Record manual updates and responses.
- Automatically record supported complaint creation and status-change events.
- Review previous complaint activity.

### Reports and Export
- Generate complaint summaries.
- Export complaint information as CSV.
- Generate PDF case summaries.
- Organize complaint information for personal records.

### Hybrid Complaint Submission
- Prepare complaint documents for official submission.
- Print or save prepared documents as PDF.
- Open external official complaint portals.
- Record submission dates, channels and reference numbers.
- Track the progress of externally submitted complaints.

### Profile and Settings
- Personal account information.
- Account management.
- Individual citizen workspace.

## 4. Technology Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Application framework |
| React | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| Supabase Auth | Authentication |
| Supabase PostgreSQL | Database |
| Supabase Storage | Private evidence storage |
| Supabase RLS | Data access security |
| Vercel | Hosting and deployment |
| GitHub | Version control |

## 5. Architecture

CivicTrack uses a modern web application architecture.

**Frontend**
- Next.js App Router
- React components
- TypeScript
- Responsive interface

**Backend Services**
- Supabase authentication
- PostgreSQL database
- Supabase Storage
- Row Level Security policies

**Deployment**
- GitHub source repository
- Vercel production hosting

## 6. Live Project

**Production URL:**  
https://civictrack-self.vercel.app

**Source Code:**  
https://github.com/yashsodha1210-pixel/civictrack

The production application is hosted on Vercel and connected to Supabase services.

## 7. Installation and Local Setup

### Prerequisites

- Node.js
- npm
- Git
- Supabase account

### Step 1: Clone the Repository

```bash
git clone https://github.com/yashsodha1210-pixel/civictrack.git
```

### Step 2: Enter the Project Directory

```bash
cd civictrack
```

### Step 3: Install Dependencies

```bash
npm install
```

### Step 4: Configure Environment Variables

Create a `.env.local` file in the project root.

```env
NEXT_PUBLIC_SUPABASE_URL=https://lfnehmtxdmgqxxkqqtzm.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_TIAlm9PoFV8ee55r9npKXw_b11g0I9a
```

Replace the placeholders with your own Supabase project values.

Never commit `.env.local` or private credentials to GitHub.

### Step 5: Configure Supabase

Create a Supabase project and configure:

- Authentication.
- PostgreSQL database tables.
- Row Level Security policies.
- Private evidence storage bucket.
- Storage access policies.

The application requires the CivicTrack database schema and security policies to be configured before its data-management features can operate.

### Step 6: Start the Development Server

```bash
npm run dev
```

Open:

http://localhost:3000

### Step 7: Production Checks

Run:

```bash
npm run lint
```

```bash
npm run build
```

## 8. Environment Variables

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |

These values should be configured locally in `.env.local` and in the Vercel project environment settings.

Do not expose Supabase service-role keys, database passwords, or other private credentials.

## 9. Security and Privacy

CivicTrack uses Supabase authentication, database Row Level Security and private evidence storage.

Security measures implemented include:

- Authenticated user access.
- User-specific complaint records.
- Row Level Security policies.
- Private evidence storage.
- Restricted evidence access.
- Temporary signed URLs for accessing private files.

Each citizen's records are intended to remain separate from other users' records.

Security testing has included separate-account access checks and signed URL expiration checks. These checks do not constitute an independent security audit.

## 10. Important Platform Limitations

CivicTrack does not currently claim official government integration.

- It does not independently verify government complaint statuses.
- Complaint statuses and authority responses are manually recorded by users.
- Citizens submit complaints through the relevant external official channels.
- CivicTrack helps prepare, organize and track complaint information.
- Direct government API submission may be considered in the future if authorized integrations become available.

## 11. Future Improvements

Potential future development includes:

- Authorized government department API integrations.
- Email notifications for follow-up deadlines.
- Advanced analytics and reporting.
- Improved document generation.
- Additional language support.
- Enhanced accessibility.
- Progressive Web App capabilities.
- More advanced mobile experience.

## 12. Project Development

CivicTrack is being developed as a citizen-first platform focused on improving personal complaint organization, documentation and follow-up.

The project prioritizes usability, privacy, responsive design and transparent complaint tracking.

## 13. Contributing

Contributions, suggestions and feedback are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Test the application.
5. Submit a pull request.

## 14. License

A formal open-source license has not yet been specified. All rights remain with the project owner unless a license is added to this repository.

---

**CivicTrack — From Complaint to Closure.**

*A better way to organize, document and follow up on citizen complaints.*
