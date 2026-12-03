# Student Academic Resource Exchange
## Systems Analysis and Design (SYSAD) — DFD & System Administration Specifications

**Institution / Target:** EARIST (Eulogio "Amang" Rodriguez Institute of Science and Technology)  
**Project Group:**
- **Baron, Mary Ann D.** (Project Leader)
- **Bernardo, Allissa Grace V.** (Quality Assurance)
- **Pinlac, Giane Carla G.** (Documentation)
- **Miranda, Richard John S.** (System Administration)

---

## 1. Context Diagram (Level 0)

```mermaid
flowchart TD
    %% External Entities
    Student["External Entity: Student"]
    Admin["External Entity: Administrator"]

    %% Central System Process
    System(("0.0<br/>Student Academic<br/>Resource Exchange"))

    %% Student Data Flows
    Student -->|"Registration / Login Details"| System
    System -->|"Authentication Result"| Student
    Student -->|"Search Queries & Filters"| System
    System -->|"Search Results & Resource Details"| Student
    Student -->|"Uploaded Academic Resources"| System
    System -->|"Upload Confirmation"| Student
    Student -->|"Download Requests & Ratings/Reviews"| System
    System -->|"Downloaded Resources & Rating/Review Confirmation"| Student

    %% Administrator Data Flows
    Admin -->|"User Management & Resource Moderation Requests"| System
    System -->|"User Information, Resource Information, and System Reports"| Admin

    %% Styling
    classDef entity fill:#e0f2fe,stroke:#0369a1,stroke-width:2px,color:#0f172a,font-weight:bold;
    classDef process fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f,font-weight:bold;
    class Student,Admin entity;
    class System process;
```

---

## 2. Level 0 DFD (Diagram 0)

```mermaid
flowchart TB
    %% External Entities
    Student["External Entity: Student"]
    Admin["External Entity: Administrator"]

    %% Core System Processes
    P1(("1.0<br/>Manage User<br/>Accounts"))
    P2(("2.0<br/>Search and Manage<br/>Academic Resources"))
    P3(("3.0<br/>Manage<br/>Downloads"))
    P4(("4.0<br/>Manage Ratings<br/>and Reviews"))
    P5(("5.0<br/>System<br/>Administration"))

    %% Data Stores
    D1[("D1: User Database")]
    D2[("D2: Academic Resources Database")]
    D3[("D3: Download Records")]
    D4[("D4: Ratings and Reviews Database")]

    %% Process 1.0 Flows
    Student -->|"Registration / Login Details"| P1
    P1 -->|"Authentication Result"| Student
    P1 <-->|"User Credentials & Roles"| D1

    %% Process 2.0 Flows
    Student -->|"Search Queries and Filters"| P2
    P2 -->|"Search Results & Resource Details"| Student
    Student -->|"Academic Resource Files and Details"| P2
    P2 -->|"Upload Confirmation"| Student
    P2 <-->|"Resource Files, Metadata & Categories"| D2

    %% Process 3.0 Flows
    Student -->|"Download Request"| P3
    P3 -->|"Downloaded Resource"| Student
    P3 -->|"Download Record"| D3

    %% Process 4.0 Flows
    Student -->|"Rating and Review Data"| P4
    P4 -->|"Rating/Review Confirmation"| Student
    P4 <-->|"Ratings, Reviews & Comments"| D4

    %% Process 5.0 System Administration Flows
    Admin -->|"User Management Data"| P5
    Admin -->|"Resource Moderation Instructions"| P5
    P5 -->|"System Reports"| Admin

    %% Process 5.0 to Data Stores
    P5 <-->|"User Status & Roles"| D1
    P5 <-->|"Moderated Resources"| D2
    P5 <-->|"Activity Logs & Records"| D3
    P5 <-->|"Flagged Feedback & Reviews"| D4

    %% Styling
    classDef entity fill:#e0f2fe,stroke:#0369a1,stroke-width:2px,color:#0f172a,font-weight:bold;
    classDef process fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f,font-weight:bold;
    classDef store fill:#ecfdf5,stroke:#059669,stroke-width:2px,color:#064e3b,font-weight:bold;

    class Student,Admin entity;
    class P1,P2,P3,P4,P5 process;
    class D1,D2,D3,D4 store;
```

---

## 3. Level 1 DFD: Process 2.0 (Search and Manage Academic Resources)

```mermaid
flowchart LR
    %% External Entity
    Student["External Entity: Student"]

    %% Sub-processes of 2.0
    P21(("2.1<br/>Search and Filter<br/>Resources"))
    P22(("2.2<br/>Upload<br/>Resources"))
    P23(("2.3<br/>View Resource<br/>Details"))
    P24(("2.4<br/>Download<br/>Resources"))

    %% Data Stores
    D2[("D2: Academic Resources Database")]
    D3[("D3: Download Records")]

    %% Process 2.1 Flows
    Student -->|"Search Keywords / Subject Filters"| P21
    P21 <-->|"Resource Index & Query Data"| D2
    P21 -->|"Matching Resources / Search Results"| Student

    %% Process 2.2 Flows
    Student -->|"Resource Files / Details / Category"| P22
    P22 -->|"Resource Files / Details"| D2
    P22 -->|"Upload Confirmation"| Student

    %% Process 2.3 Flows
    Student -->|"Resource Selection"| P23
    P23 <-->|"Fetch Resource Info & Download Count"| D2
    P23 -->|"Resource Details / Download Count"| Student

    %% Process 2.4 Flows
    Student -->|"Download Request"| P24
    D2 -->|"Resource File"| P24
    P24 -->|"Downloaded File"| Student
    P24 -->|"Download Record"| D3

    %% Styling
    classDef entity fill:#e0f2fe,stroke:#0369a1,stroke-width:2px,color:#0f172a,font-weight:bold;
    classDef process fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f,font-weight:bold;
    classDef store fill:#ecfdf5,stroke:#059669,stroke-width:2px,color:#064e3b,font-weight:bold;

    class Student entity;
    class P21,P22,P23,P24 process;
    class D2,D3 store;
```

---

## 4. System Administration Application Modules (Slide 05 Specifications)

| Module # | Module Name | Scope & Operational Responsibilities |
| :---: | :--- | :--- |
| **01** | **User Management** | Managing student accounts, approval/suspension status, and implementing role-based permissions (RBAC) for students and administrators. |
| **02** | **Resource Moderation** | Reviewing uploaded materials, vetting copyright/appropriateness, and removing invalid or unauthorized content. |
| **03** | **Database Management** | Managing relational database operations to securely store student accounts, resources, ratings, reviews, and download records. |
| **04** | **System Monitoring** | Tracking real-time system activity, server bandwidth, resource usage, active downloads, and overall platform performance. |
| **05** | **Security Management** | Applying multi-factor/token authentication, password hashing, access controls, and protection against SQLi/XSS/data breaches. |
| **06** | **Backup and Recovery** | Automating scheduled database dumps and encrypted resource file backups to prevent catastrophic data loss. |
| **07** | **Storage Management** | Managing server and cloud disk storage limits for uploaded reviewers, notes, study materials, and PDF/DOCX academic files. |
| **08** | **Content Management** | Managing subject taxonomy, curriculum tags, resource metadata, flagged reports, and institutional audit records. |
