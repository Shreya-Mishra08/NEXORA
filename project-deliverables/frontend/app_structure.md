# Next.js App Router Deliverable Structure

```text
app/
├── layout.tsx                      # Root ThemeProvider, Plus Jakarta Sans / DM Sans fonts, ToastProvider
├── page.tsx                        # Landing page (Hero, animated preview, capabilities, workflow)
├── (auth)/
│   ├── login/page.tsx              # Student login with validation & password visibility toggle
│   └── register/page.tsx           # Student registration creating User + StudentProfile
└── (workspace)/
    ├── layout.tsx                  # Protected Route guard, Sidebar + Top Breadcrumb Header
    ├── dashboard/page.tsx          # KPI cards, Recharts proficiency chart, deadlines, AI preview
    ├── internships/page.tsx        # Kanban board + Table view, CRUD modal, search & filters
    ├── skills/page.tsx             # Skill cards, sliders, category filters, proficiency chart
    ├── certificates/page.tsx       # Certificates upload vault + Learning courses tracker
    ├── ai-coach/page.tsx           # Gemini Career Coach gap diagnostics, roadmap, history
    └── profile/page.tsx            # Profile editor, theme preference, OpenAPI & Postman docs
```
