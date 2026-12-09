# Wiki CUSAT - Comprehensive Architecture & Design Document

This document outlines the architecture, database schema, AI strategy, and deployment plan for the highly scalable Wiki CUSAT platform, expanding it from a localized UI prototype into a production-grade full-stack university ecosystem.

---

## 1. Full Folder Structure (Monorepo Approach)

```text
wiki-cusat/
├── frontend/                 # React.js SPA (Current Scope)
│   ├── public/
│   ├── src/
│   │   ├── assets/           # Images, icons, static files
│   │   ├── components/       # Reusable UI components
│   │   │   ├── Map/          # Leaflet map components with animations
│   │   │   ├── Chat/         # AI Collaboration Engine UI
│   │   │   ├── Dashboard/    # User recommendation dashboard
│   │   │   └── Shared/       # Buttons, modals, bento cards (Tailwind)
│   │   ├── pages/            # Route components (Home, InstitutionDetail, Profile)
│   │   ├── services/         # API client functions (Axios)
│   │   ├── store/            # State management (Redux/Zustand)
│   │   ├── types/            # TypeScript interfaces
│   │   ├── utils/            # Helper functions
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── tailwind.config.js    # Pre-configured for Tailwind CSS utility classes
│
├── backend/                  # Django REST Framework (New)
│   ├── manage.py
│   ├── core/                 # Main project settings & WSGI/ASGI
│   ├── apps/                 # Django Apps
│   │   ├── core_platform/    # Multi-tenancy (Universities), base models
│   │   ├── institutions/     # Map data, facilities, faculty directory
│   │   ├── users/            # Custom user model, profiles, RBAC roles
│   │   ├── activities/       # Events, active projects, clubs
│   │   ├── intelligence/     # ML Recommendation Engine logic
│   │   └── ai_collab/        # OpenAI API integration, vector embeddings
│   ├── requirements.txt
│   └── Dockerfile
│
├── docker-compose.yml        # Local dev environment (Postgres, Redis, Django, React)
└── README.md
```

---

## 2. Database Schema (PostgreSQL + pgvector)

The database must be designed for **multi-tenancy** to support scaling to other universities (e.g., `tenant_id` on all core entities).

### Core Entities
*   **Tenant (University)**: `id`, `name`, `domain`, `theme_config`, `bounds_polygon`
*   **User**: `id`, `tenant_id`, `role` (student, faculty, admin), `email`, `password_hash`, `created_at`
*   **UserProfile**: `user_id` (FK), `bio`, `major`, `skills` (JSONB), `interests` (JSONB)
*   **Institution (Department/School)**: `id`, `tenant_id`, `name`, `category`, `description`, `latitude`, `longitude`, `faculty_count`
*   **Faculty**: `id`, `institution_id` (FK), `user_id` (FK), `name`, `designation`, `research_areas`
*   **Event/Activity**: `id`, `institution_id` (FK), `title`, `description`, `date`, `event_type`
*   **Project**: `id`, `institution_id` (FK), `title`, `description`, `student_ids` (M2M), `mentor_id` (FK), `tags`

### ML & Recommendation Entities
*   **UserInteraction**: `id`, `user_id`, `event_id/project_id`, `interaction_type` (view, join, save), `timestamp`
*   **ItemSimilarity**: `item_a_id`, `item_b_id`, `similarity_score` (Materialized View or nightly updated table via Celery)

### AI Collaboration Entities (Requiring `pgvector`)
*   **ProjectEmbedding**: `project_id`, `embedding_vector` (vector(1536) for OpenAI `text-embedding-3-small`)
*   **UserSkillEmbedding**: `user_id`, `embedding_vector` (vector(1536))

---

## 3. High-Level API Design (REST)

### Map & Institutions
*   `GET /api/v1/institutions/` - Retrieve all plotting points and base data for the 15 highlighted institutions (filtered by subdomain tenant).
*   `GET /api/v1/institutions/<id>/` - Retrieve complete 80% screen popup data (Faculty, Projects, Placements).

### Activity Recommendation System
*   `POST /api/v1/activities/<id>/interact/` - Log implicit (views) or explicit (RSVP/saves) user telemetry.
*   `GET /api/v1/recommendations/cross-dept/` - Fetch ML-sorted activities happening outside the user's registered home department, ranked by vector similarity to their historical interactions.

### AI Engine (Project Decomposition)
*   `POST /api/v1/ai/decompose-project/`
    *   **Payload**: `{ "query": "I want to build a smart irrigation system" }`
    *   **Response**: `{ "roadmap": ["Sensor Array", "Backend API", "Mobile App"], "submodules": [...] }`
*   `POST /api/v1/ai/match-collaborators/`
    *   **Payload**: `{ "submodule_embedding_reference": "..." }`
    *   **Response**: `{ "suggested_students": [...], "suggested_faculty": [...], "past_projects": [...] }`

---

## 4. ML Pipeline Outline (Recommendation Engine)

**Goal:** Prevent siloing by intelligently recommending events happening in *other* departments.

1.  **Telemetry Ingestion:** Real-time logging of user activity via Redis Pub/Sub queues.
2.  **Feature Engineering:** Extract keywords/TF-IDF concepts from event titles, descriptions, and tag arrays.
3.  **Model Selection:**
    *   **Cold Start (New Users):** Content-based filtering using their declared major and interests.
    *   **Warm State:** Collaborative filtering (e.g., Matrix Factorization using Surprise library or implicit feedback ALS models). "Users who attended Marine Science Event X also liked Engineering Event Y."
4.  **Processing (Celery Task Queue):** Execute heavy similarity recalibrations nightly. High-velocity metrics (live trending) are cached in Redis.
5.  **Delivery:** The Django `/recommendations/` endpoint suppresses events occurring within the user's *own* department to intentionally surface high-scoring out-of-department opportunities.

---

## 5. AI Integration Plan & Collaboration Engine

**Goal:** Act as a "matching engine" for students proposing massive projects.

1.  **Decomposition (LLM Inference):**
    *   User submits an idea to the Chatbot UI.
    *   Django backend queries OpenAI `gpt-4-turbo` heavily restricted by a System Prompt enforcing strict JSON outputs outlining a technical roadmap and modularizing the idea into 3-5 subcomponents.
2.  **Vectorization (Embeddings):**
    *   Each generated subcomponent text is sent to OpenAI's `text-embedding-3-small` model to generate a 1536-dimensional float array.
3.  **Similarity Search (`pgvector`):**
    *   Execute an L2 distance or Cosine Similarity SQL query in PostgreSQL against the `ProjectEmbedding` and `UserSkillEmbedding` tables.
4.  **Synthesis:**
    *   Django aggregates the highest scoring records (Nearest Neighbors) and returns the JSON payload containing the structured roadmap mapping directly to actual CUSAT students, faculty, and historical projects capable of fulfilling those submodules.

---

## 6. Deployment Strategy

The application is containerized and separated into independent scaling planes.

**Infrastructure:**
*   **Web Frontend:** React app built and deployed to **Vercel** or **AWS Amplify** for global edge CDN caching.
*   **Backend API Services:** Django REST running behind Gunicorn/Uvicorn. Containerized via Docker and deployed to **AWS ECS (Elastic Container Service)** or **DigitalOcean App Platform** behind an Application Load Balancer.
*   **Database Tier:** **AWS RDS (PostgreSQL)** with the `pgvector` extension explicitly installed.
*   **Cache & Queue Tier:** Managed **Redis** (AWS ElastiCache) handling both caching and serving as the message broker for Celery asynchronous workers.

**Scalability (Multi-University):**
*   Tenant resolution occurs at edge routing (e.g., examining the `Host` header for `cusat.wiki.com` vs `stanford.wiki.com`).
*   Database tables partition data purely by the `tenant_id` foreign key, allowing all universities to share the same underlying scaled architecture while preventing data leakage.
