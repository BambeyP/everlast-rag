# Everlast RAG - YouTube Video Q&A System

YouTube has become a massive repository of knowledge—tutorials, lectures, interviews, and deep dives on virtually any topic. However, finding specific information within hours of video content is tedious. This project addresses that problem by building a Retrieval-Augmented Generation (RAG) system that ingests YouTube video transcripts and enables natural language Q&A over them. Users can ask questions and receive grounded answers with source citations, turning passive video libraries into searchable, interactive knowledge bases.

![Tech Stack](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![Supabase](https://img.shields.io/badge/Supabase-pgvector-green?logo=supabase)
![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4o--mini-blue?logo=openai)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?logo=typescript)

## Features

- **YouTube Video Ingestion**: Paste any YouTube video URL to extract and index its transcript
- **Playlist Support**: Ingest entire YouTube playlists with a single URL
- **Workspaces**: Organize videos into separate workspaces for different projects
- **Duplicate Detection**: Automatically skips videos that are already in the workspace
- **Semantic Search**: Find relevant content using vector similarity search with pgvector
- **AI-Powered Q&A**: Ask questions and get answers based on video content with source citations
- **Modern Dark UI**: Clean, accessible interface with Tailwind CSS
- **Real-time Feedback**: Loading states, progress indicators, and error handling

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (Next.js)                        │
│  ┌──────────────────┐    ┌──────────────────────────────────┐  │
│  │   IngestPanel    │    │           ChatPanel              │  │
│  │  URL Input Form  │    │    Q&A Chat Interface            │  │
│  └────────┬─────────┘    └──────────────┬───────────────────┘  │
└───────────┼─────────────────────────────┼──────────────────────┘
            │                             │
            ▼                             ▼
┌───────────────────────┐    ┌───────────────────────────────────┐
│    /api/ingest        │    │          /api/ask                 │
│  ┌─────────────────┐  │    │  ┌─────────────────────────────┐  │
│  │ YoutubeLoader   │  │    │  │   Similarity Search         │  │
│  │ TextSplitter    │  │    │  │   Context + Timestamps      │  │
│  │ OpenAI Embed    │  │    │  │   GPT-4o-mini Response      │  │
│  └────────┬────────┘  │    │  └──────────────┬──────────────┘  │
└───────────┼───────────┘    └─────────────────┼─────────────────┘
            │                                  │
            ▼                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Supabase (PostgreSQL + pgvector)             │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  workspaces: id, name                                      │  │
│  │  videos: id, workspace_id, video_id, title, channel, url  │  │
│  │  chunks: id, video_id, content, embedding                 │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Database Schema

The database uses a normalized structure:

- **workspaces** - Separate collections of videos for different projects
- **videos** - YouTube video metadata (title, channel, URL)
- **chunks** - Transcript segments with embeddings

```
workspace (1) ──< video (n) ──< chunk (n)
```

## Tech Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| Frontend | Next.js 15 (App Router) | React framework with server components |
| Styling | Tailwind CSS | Utility-first CSS with dark theme |
| Database | Supabase PostgreSQL | Cloud-hosted Postgres with pgvector |
| Vector Search | pgvector | Efficient similarity search |
| Embeddings | OpenAI text-embedding-3-small | 1536-dimensional vectors |
| LLM | OpenAI GPT-4o-mini | Question answering |
| RAG Framework | LangChain.js | Document loading, splitting, vector store |
| YouTube | youtube-transcript | Transcript extraction with multi-language support |

## Getting Started

### Prerequisites

- Node.js 18+
- Supabase account (free tier works)
- OpenAI API key

### 1. Clone and Install

```bash
cd everlast-rag
npm install
```

### 2. Set Up Supabase

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Go to SQL Editor and run the **full schema** from `supabase-schema.sql`

The schema creates:
- `workspaces` table with a default workspace
- `videos` table for video metadata
- `chunks` table with vector embeddings and timestamps
- `match_chunks` function for similarity search
- `get_chunk_count` and `get_video_count` helper functions

3. Get your project URL and service role key from Settings > API

### 3. Configure Environment

Create a `.env.local` file:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
OPENAI_API_KEY=sk-your-openai-api-key
```

### 4. Run the App

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to use the app.

## Usage

### Ingesting Videos

1. Paste a YouTube video or playlist URL
2. Click "Ingest" to extract the transcript
3. The system will:
   - Check for duplicates (skip if already exists)
   - Fetch the video transcript
   - Split into ~600 character chunks
   - Generate embeddings using OpenAI
   - Store in Supabase with video metadata

### Asking Questions

1. Type your question in the chat input
2. The system will:
   - Search for up to 10 candidate chunks
   - Return the top 5 most relevant chunks as context
   - Send context to GPT-4o-mini with learning-focused prompt
   - Return an answer with source citations linking to the videos

## API Endpoints

### POST /api/ingest

Ingest a YouTube video transcript.

**Request:**
```json
{
  "url": "https://www.youtube.com/watch?v=VIDEO_ID",
  "workspaceId": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Successfully processed 1 video(s)",
  "videosProcessed": 1,
  "videosSkipped": 0,
  "chunksStored": 15
}
```

### POST /api/ask

Ask a question about ingested videos.

**Request:**
```json
{
  "question": "What are the main topics discussed?",
  "workspaceId": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "answer": "Based on the video transcripts...",
  "sources": [
    {
      "title": "Video Title",
      "channel": "Channel Name",
      "videoId": "VIDEO_ID",
      "url": "https://www.youtube.com/watch?v=VIDEO_ID",
      "similarity": 0.85
    }
  ]
}
```

### GET /api/stats

Get statistics for a workspace.

**Response:**
```json
{
  "videoCount": 5,
  "chunkCount": 150
}
```

## Design Decisions

### Why LangChain?

I chose LangChain.js because I had prior experience with the framework. Components used:
- `RecursiveCharacterTextSplitter` for chunking transcripts
- `OpenAIEmbeddings` for generating vectors

For YouTube transcript fetching, the main `youtube-transcript` library had reliability issues, so I opted for a community fork (`@danielxceron/youtube-transcript`) that includes multi-language fallback support—important since many videos have auto-generated captions in various languages.

### Why GPT-4o-mini?

Fast response times are essential for a chat-based UX. GPT-4o-mini provides a good balance of speed, cost, and quality—especially in a RAG context where the model receives strong grounding from retrieved context.

### Chunking & Retrieval Configuration

The current settings (600 character chunks, 150 character overlap, IVFFlat with lists=100, similarity threshold of 0.3) represent a reasonable starting balance, but are subject to fine-tuning.

### YouTube-Specific Metadata

The video metadata schema includes channel name, title, and URL to enable filtering by source. This could be extended with channel ID, language, upload date, and other attributes for more granular retrieval—for example, filtering by recency or preferred channels.

---

## Future Exploration

### Advanced Retrieval Techniques

Several techniques could improve retrieval quality but require testing and iteration beyond the current project scope:

- **MMR (Maximal Marginal Relevance)**: Increase diversity in retrieved chunks to avoid returning near-duplicate content
- **Reranking**: Use a cross-encoder or secondary model to rerank top candidates—though likely too expensive for a lightweight application like this
- **Dynamic context sizing**: Run queries through a cheap model first to estimate optimal context size and k value
- **Hybrid search**: Combine vector similarity with keyword search (BM25/tsvector) for better handling of exact terms

### Timestamp Linking

Linking chunks back to specific video timestamps would significantly improve the user experience by allowing users to jump directly to the relevant moment. Taking this further, embedding a YouTube player widget directly in the app to dynamically navigate to referenced moments would be a compelling feature. However, YouTube transcript APIs are notoriously flaky with timestamp accuracy, so I decided to defer this rather than stick to something unreliable for now.

---

## Inspiration

[Edmund Yong](https://www.youtube.com/@edmundyong) has a really interesting implementation of something similar as a Chrome extension—worth checking out.

## Project Structure

```
everlast-rag/
├── app/
│   ├── layout.tsx          # Root layout with dark theme
│   ├── page.tsx            # Main page with workspace state
│   ├── globals.css         # Tailwind + custom styles
│   └── api/
│       ├── ingest/route.ts # Video/playlist ingestion endpoint
│       ├── ask/route.ts    # Q&A endpoint with source citations
│       ├── stats/route.ts  # Video & chunk count endpoint
│       └── workspaces/     # Workspace CRUD endpoints
│           ├── route.ts    # GET/POST workspaces
│           └── [id]/route.ts # DELETE workspace
├── components/
│   ├── Header.tsx          # App header with workspace dropdown
│   ├── IngestPanel.tsx     # URL input panel
│   ├── ChatPanel.tsx       # Q&A chat interface
│   ├── MessageBubble.tsx   # Chat message component
│   └── WorkspaceModal.tsx  # Create workspace modal
├── lib/
│   ├── supabase.ts         # Supabase client + types
│   ├── vectorStore.ts      # Vector store operations
│   ├── youtube.ts          # YouTube transcript utilities
│   └── embeddings.ts       # OpenAI embeddings
├── supabase-schema.sql     # Database schema (workspaces, videos, chunks)
├── .env.local.example      # Environment template
└── README.md
```

## License

MIT

---

Built for the **Everlast AI** recruiting challenge.
