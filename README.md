# EARIST Student Academic Resource Exchange System
## Systems Analysis & Design (SYSAD) Final Project (2026)

A full-stack, secure, web-based academic platform where EARIST students can upload, share, search, browse, download, rate, and review academic resources, with an 8-module administrative console for account management, resource moderation, database operations, monitoring, backups, and security enforcement.

---

## 👥 Project Team
- **Baron, Mary Ann D.** — Project Leader
- **Bernardo, Allissa Grace V.** — Quality Assurance
- **Pinlac, Giane Carla G.** — Documentation
- **Miranda, Richard John S.** — System Administration & Architecture

---

## 🚀 Quick Start (One Command)

### Prerequisites
- Node.js (v18+)
- npm (v9+)

### Running the Application
From this directory (`c:\Users\cyber\Desktop\SYSAD`):

```bash
# 1. Run the unified full-stack server
npm start
```

The system will start on **`http://localhost:5000`**.  
Open your browser to [http://localhost:5000](http://localhost:5000) to access the complete application!

*(Optional development mode: `npm run client` in a separate terminal runs the Vite live-reload dev server on port 5173).*

---

## 🔑 Pre-Seeded Accounts (Defense & Testing)

| Role | Email | Password | Student ID | Department |
| :--- | :--- | :--- | :--- | :--- |
| **Administrator** | `admin@earist.edu.ph` | `Admin123!` | *N/A (Admin)* | College of Computer Studies |
| **Student** | `maryann.baron@earist.edu.ph` | `Password123!` | `2023-01452` | BS Information Technology |
| **Student** | `richard.miranda@earist.edu.ph` | `Password123!` | `2023-01488` | BS Information Technology |
| **Student** | `allissa.bernardo@earist.edu.ph` | `Password123!` | `2023-01502` | BS Computer Science |
| **Student** | `giane.pinlac@earist.edu.ph` | `Password123!` | `2023-01511` | BS Information Technology |

*The login page also provides **One-Click Quick Login buttons** for instant demonstration during your presentation.*

---

## 🏗️ System Architecture & DFD Mapping

### Data Flow Diagram (DFD) Compliance
- **Process 1.0 (Manage User Accounts)**: Registration, JWT session login, profile management, and role-based permissions (`users` table / D1).
- **Process 2.0 (Search & Manage Academic Resources)**:
  - **2.1 Search and Filter**: Real-time keyword query, subject filters, category filters, format filters, and sorting.
  - **2.2 Upload Resources**: File attachment (PDF/DOCX/PPTX up to 25MB), metadata storage, and pending moderation queue.
  - **2.3 View Resource Details**: Dedicated page with uploader info, star ratings, and community reviews.
  - **2.4 Download Resources**: Authenticated streaming delivery, download count tracking, and transaction logging (`download_records` / D3).
- **Process 3.0 (Manage Downloads)**: Real-time download logs and personal history tracking.
- **Process 4.0 (Manage Ratings & Reviews)**: 1-to-5 star evaluation, written reviews, duplicate prevention via upsert, and deletion.
- **Process 5.0 (System Administration Suite)**:
  - **01 User Management**: Account activations, deactivations, role assignments.
  - **02 Resource Moderation**: Approve, reject with custom student feedback, archive, report triage.
  - **03 Database Management**: Raw schema and tabular inspection across all 10 relational tables.
  - **04 System Monitoring**: Audit telemetry feed, activity logs, download rankings.
  - **05 Security Management**: Bcrypt salted hashes (10 rounds), route guards, SQL injection protection.
  - **06 Backup and Recovery**: 1-click SQLite snapshots and full ZIP archives with restore capability.
  - **07 Storage Management**: Real physical disk usage metrics, file distribution, largest files list.
  - **08 Content Management**: CRUD for Subjects, Categories, and Broadcast Announcements.

---

## 📁 Project Structure

```
SYSAD/
├── client/                     # React 18 (Vite SPA) Frontend
│   ├── src/
│   │   ├── api/client.js       # Fetch wrapper with JWT headers
│   │   ├── context/AuthContext # Auth & Session Context
│   │   ├── components/         # Navbar, Sidebar, Modals
│   │   ├── views/student/      # Student Dashboard, Catalog, Details, Uploads, History
│   │   ├── views/admin/        # Modules 01 to 08 Admin Views
│   │   └── views/auth/         # Login & Register
│   └── dist/                   # Production compiled bundle
├── server/                     # Node.js + Express REST API Backend
│   ├── db.js                   # SQLite schema, WAL mode, seed engine
│   ├── middleware/auth.js      # JWT & RBAC route guards
│   ├── routes/auth.js          # Authentication endpoints
│   ├── routes/resources.js     # Resource catalog, multer upload & stream download
│   ├── routes/reviews.js       # 1-5 star ratings & review upserts
│   ├── routes/meta.js          # Subjects, categories, announcements
│   ├── routes/admin.js         # Modules 01 to 08 implementation
│   └── index.js                # Express main server
├── uploads/                    # Secure local server document storage
├── backups/                    # Automated database snapshots & ZIP archives
├── database.sqlite             # ACID-compliant Relational Database
├── DFD_and_System_Admin_Documentation.md # SYSAD presentation documentation & DFDs
└── package.json
```
