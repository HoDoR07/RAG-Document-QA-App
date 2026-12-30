# RAG Document Q&A App

An AI-powered **Retrieval-Augmented Generation (RAG)** application that allows users to upload PDF documents and ask questions based on their content.

The application retrieves relevant information from uploaded documents using vector similarity search and generates context-aware answers using Google's Gemini AI.

## Features

- User registration and login
- JWT-based authentication
- Secure password hashing
- Upload and manage PDF documents
- PDF text extraction and chunking
- Semantic embeddings using Hugging Face
- FAISS vector database for similarity search
- Context-aware answers using Google Gemini
- Conversation and chat history
- PostgreSQL database integration
- User-specific document access
- Delete uploaded documents and associated conversations
- Responsive web interface

## Technology Stack

| Category | Technologies |
|---|---|
| Backend | Python, FastAPI |
| Frontend | HTML, CSS, JavaScript |
| Templates | Jinja2 |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Authentication | JWT, Argon2 |
| PDF Processing | PyPDF |
| Embeddings | Sentence Transformers |
| Embedding Model | all-MiniLM-L6-v2 |
| Vector Database | FAISS |
| LLM | Google Gemini |
| Framework | LangChain |
| Version Control | Git, GitHub |

## How It Works

1. A user registers or logs into the application.
2. The user uploads a PDF document.
3. The application extracts text from the PDF.
4. Extracted text is divided into smaller chunks.
5. Hugging Face generates embeddings for each chunk.
6. FAISS stores the embeddings for similarity search.
7. The user asks a question about the uploaded document.
8. The retriever finds the three most relevant chunks.
9. Relevant context and the question are sent to Gemini.
10. Gemini generates an answer based on the retrieved document context.

## RAG Architecture

```text
              User
                |
                v
         Upload PDF
                |
                v
         PDF Extraction
                |
                v
          Text Chunking
                |
                v
       Hugging Face Embeddings
                |
                v
          FAISS Vector Store
                |
                v
         User Question
                |
                v
        Similarity Search
                |
                v
        Relevant Context
                |
                v
          Gemini LLM
                |
                v
          Final Answer
```

## Project Structure

```text
RAG-Document-QA-App/
│
├── app/
│   ├── routers/
│   │   ├── auth.py
│   │   ├── chat.py
│   │   └── documents.py
│   │
│   ├── static/
│   │   ├── css/
│   │   ├── js/
│   │   └── images/
│   │
│   ├── templates/
│   │
│   ├── config.py
│   ├── crud.py
│   ├── database.py
│   ├── main.py
│   ├── models.py
│   ├── prompts.py
│   ├── rag_pipeline.py
│   └── schemas.py
│
├── create_tables.py
├── requirements.txt
└── .gitignore
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/USERNAME/RAG-Document-QA-App.git
cd RAG-Document-QA-App
```

### 2. Create a virtual environment

```bash
python -m venv .venv
```

Activate it on Windows:

```powershell
.venv\Scripts\activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key
DATABASE_URL=your_postgresql_database_url
JWT_SECRET_KEY=your_secret_key
```

Never commit your `.env` file or expose your API keys.

### 5. Create database tables

```bash
python create_tables.py
```

Ensure PostgreSQL is running and the database exists before executing this command.

### 6. Run the application

```bash
uvicorn app.main:app --reload
```

Open the application:

http://127.0.0.1:8000

API documentation:

http://127.0.0.1:8000/docs

## Environment Variables

| Variable | Description |
|---|---|
| GEMINI_API_KEY | Google Gemini API key |
| DATABASE_URL | PostgreSQL connection URL |
| JWT_SECRET_KEY | Secret key used for JWT authentication |

## Security

- Passwords are hashed using Argon2.
- Protected APIs use JWT authentication.
- Document and conversation access is restricted to their owners.
- Environment secrets are stored outside the source code.
- Uploaded documents are validated before processing.

## Future Improvements

- Cloud deployment with persistent document storage
- Improved RAG retrieval and evaluation
- Streaming AI responses
- Support for additional document formats
- Advanced document search

## Author

**Your Name**

GitHub: [Your GitHub Profile](https://github.com/USERNAME)

---

*Built using Python, FastAPI, LangChain, FAISS, PostgreSQL and Google Gemini.*
