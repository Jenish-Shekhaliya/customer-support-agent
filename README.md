# Customer Support Agent

**Experimental / learning project.** This repo was created to learn core concepts of LLM-based agents, multi-agent orchestration, RAG, and conversation memory—not as a production-ready system.

---

## Purpose

This project is **for learning only**. It demonstrates:

- **LangGraph** – multi-agent graph (supervisor + specialist nodes: order, product, refund)
- **OpenAI** – chat completions, embeddings, tool use
- **RAG** – semantic search over a refund policy PDF (pgvector)
- **Conversation & memory** – per-conversation history, user personality, summarization and token limits
- **Checkpointing** – in-memory state persistence per thread

It is **intentionally minimal** (e.g. no auth, no production hardening) and may contain bugs or rough edges. Use it as a reference or starting point, not as-is in production.

---

## Built with Cursor

This codebase was developed **with the help of [Cursor](https://cursor.com)** (AI-assisted coding). I believe writing every line manually is less important than knowing what to build, how to integrate tools, and how to debug—so I used Cursor to accelerate implementation while focusing on design and learning.

---

## Tech Stack

- **Runtime:** Node.js, TypeScript
- **Agent framework:** LangGraph
- **LLM:** OpenAI (chat + embeddings)
- **DB:** PostgreSQL + pgvector (conversation history, RAG chunks, user personality)
- **RAG:** PDF ingest → chunks → embeddings → semantic search

---

## Setup

1. **Clone and install**
   ```bash
   git clone <your-repo-url>
   cd customer-support-agent
   npm install
   ```

2. **Environment**
   - Copy `.env.example` to `.env` (or create `.env`) and set:
     - `OPENAI_API_KEY`
     - PostgreSQL: `PG_HOST`, `PG_PORT`, `PG_DB_NAME`, `PG_USERNAME`, `PG_PASSWORD`, etc.

3. **Database**
   - Create the DB and enable pgvector.
   - Run migrations / setup for `users` (with `user_personality`), `conversation_history`, `rag_documents`, and any other tables your code expects (see `src/scripts/` for migration scripts if present).

4. **RAG (optional)**
   - Place the refund policy PDF in `src/data/` and run `npm run ingest` to chunk and embed it into `rag_documents`.

---

## Scripts

| Command | Description |
|--------|-------------|
| `npm run agent` | Run the chat agent (readline CLI). Use `npm run agent -- <conversation_id>` to resume a conversation. |
| `npm run start` | Start the app (e.g. Express server if configured). |
| `npm run ingest` | Ingest the refund policy PDF into RAG. |

---

## Project Structure (high level)

- `src/agent/` – LangGraph graph, state, and nodes (supervisor, router, order, product, refund)
- `src/agent/customer-support-agent.ts` – OpenAI calls and tools
- `src/helpers/` – DB and API helpers (conversation history, user, RAG, order, product)
- `src/utils/` – Formatting, summarization, token counting, message conversion
- `src/scripts/` – Ingest, migrations

---

## License

ISC (or your choice). Use and adapt for learning; assume no warranty.
