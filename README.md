# AI Law Helper

An AI-powered Indian legal information assistant built with **Flutter, Node.js, Ollama, and hybrid retrieval**.

AI Law Helper is a project designed to help users ask questions about Indian law and receive AI-generated explanations supported by retrieved legal information and source references.

> **Project status:** Development project. This software is intended for legal information and educational purposes, not as a substitute for professional legal advice.

## Features

- Flutter-based application interface.
- Node.js and Express backend.
- Local AI inference using Ollama.
- Qwen3 4B language model for answer generation.
- Qwen3 embedding model for semantic retrieval.
- Qdrant vector database integration.
- Hybrid retrieval using semantic search and BM25.
- Legal document preprocessing and chunking.
- Legal citation validation.
- Legal question API.
- Saved answers and question history.
- Backend health-check endpoint.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | Flutter, Dart |
| Backend | Node.js, Express.js |
| Language model | Qwen3 4B |
| Embedding model | Qwen3 Embedding 0.6B |
| AI runtime | Ollama |
| Vector database | Qdrant |
| Retrieval | Semantic search + BM25 |
| Database / storage | Local application storage and Qdrant |
| Firebase | Firebase Core |

## Architecture

```text
User
  |
  v
Flutter Application
  |
  v
Node.js / Express Backend
  |
  v
Legal Question Processing
  |
  v
Hybrid Retrieval
  |                 |
  v                 v
BM25 Search     Qdrant Vector Search
  |                 |
  +--------+--------+
           |
           v
   Retrieved Legal Context
           |
           v
    Ollama - Qwen3 4B
           |
           v
   Answer and Citation Validation
           |
           v
   Response to Flutter Application
```

## Prerequisites

Install the following before running the project:

- [Flutter SDK](https://flutter.dev/)
- [Node.js](https://nodejs.org/)
- [Ollama](https://ollama.com/)
- [Qdrant](https://qdrant.tech/)
- Git

You will also need the required Ollama models.

## Installation

### 1. Clone the repository

```powershell
git clone https://github.com/creatornebula/ai_law_helper.git
cd ai_law_helper
```

### 2. Set up the backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Review `.env` and adjust the configuration if necessary.

Default backend configuration:

```dotenv
PORT=3000
NODE_ENV=development

OLLAMA_URL=http://localhost:11434

CHAT_MODEL=qwen3:4b
EMBEDDING_MODEL=qwen3-embedding:0.6b

QDRANT_URL=http://localhost:6333
QDRANT_COLLECTION=legal_documents
```

Start the backend:

```powershell
npm start
```

For development with automatic restarts:

```powershell
npm run dev
```

### 3. Set up Ollama

Start Ollama and download the required models:

```powershell
ollama pull qwen3:4b
ollama pull qwen3-embedding:0.6b
```

Make sure the Ollama service is running at:

```text
http://localhost:11434
```

### 4. Set up Qdrant

One option is to run Qdrant using Docker:

```powershell
docker run -d --name ai-law-helper-qdrant `
  -p 6333:6333 `
  -p 6334:6334 `
  -v qdrant_storage:/qdrant/storage `
  qdrant/qdrant
```

Qdrant dashboard:

```text
http://localhost:6333/dashboard
```

### 5. Configure the legal dataset

The backend requires the processed BNS legal dataset at:

```text
legal-data/processed/bns/bns-2023-canonical.json
```

**Important:** The processed dataset is currently excluded from Git by `.gitignore`. It is therefore not automatically available after cloning this repository.

Obtain or generate the dataset using the project's legal-data processing workflow before starting the backend. The backend cannot start successfully without the required canonical JSON file.

The Qdrant collection must also contain the relevant legal document embeddings for semantic retrieval to work correctly.

### 6. Set up the Flutter application

Open another PowerShell terminal at the repository root:

```powershell
cd C:\Projects\ai_law_helper
flutter pub get
```

Run the application:

```powershell
flutter run
```

The development backend URL is selected automatically according to the platform:

| Platform | Default URL |
|---|---|
| Android Emulator | `http://10.0.2.2:3000` |
| Windows / Linux / macOS | `http://localhost:3000` |
| Flutter Web | `http://localhost:3000` |

For a physical Android device, configure the backend URL using your computer's local network IP address:

```powershell
flutter run --dart-define=API_BASE_URL=http://YOUR_COMPUTER_IP:3000
```

For release builds, the application requires an HTTPS backend URL:

```powershell
flutter build apk --dart-define=API_BASE_URL=https://your-backend-domain.com
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Checks backend availability |
| POST | `/api/test-ai` | Tests AI integration |
| POST | `/api/legal/question` | Processes a legal question |

Default backend address:

```text
http://localhost:3000
```

## Project Structure

```text
ai_law_helper/
|
|-- android/
|-- lib/
|   |-- core/
|   |   |-- config/
|   |   |-- network/
|   |-- data/
|   |   |-- models/
|   |-- features/
|   |-- app.dart
|   |-- main.dart
|
|-- backend/
|   |-- src/
|   |   |-- preprocessing/
|   |   |-- rag/
|   |   |-- services/
|   |-- server.js
|   |-- package.json
|   |-- .env.example
|
|-- legal-data/
|-- docs/
|-- test/
|-- pubspec.yaml
|-- README.md
```

## Testing

Flutter tests:

```powershell
flutter analyze
flutter test
```

Backend startup:

```powershell
cd backend
npm start
```

Health-check URL:

```text
http://localhost:3000/api/health
```

## Legal Information Disclaimer

AI Law Helper is an educational and informational project. AI-generated responses may contain errors, omissions, or outdated interpretations.

Always verify legal provisions against authoritative and up-to-date sources, including [India Code](https://www.indiacode.nic.in/).

This application does not provide legal representation or replace advice from a qualified legal professional.

## Future Improvements

- Expand the supported Indian legal document collection.
- Improve retrieval accuracy and citation verification.
- Add additional legal acts and amendments.
- Improve deployment and production configuration.
- Expand automated testing and evaluation.

## License

License and redistribution terms are yet to be finalized. Do not assume that third-party legal documents or datasets included or processed by this project are freely redistributable.
