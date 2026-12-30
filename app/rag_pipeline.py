from pathlib import Path
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_community.vectorstores import FAISS
from langchain_google_genai import ChatGoogleGenerativeAI
from app.config import GEMINI_API_KEY, FAISS_DIR
from app.prompts import SYSTEM_PROMPT


# 1. Initialize Embedding Model

embedding_model = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)

# 2. Initialize Gemini Model

if not GEMINI_API_KEY:
    raise ValueError("GEMINI_API_KEY is missing from .env")


llm = ChatGoogleGenerativeAI(
    model="gemini-3.5-flash-lite",
    google_api_key=GEMINI_API_KEY,
    temperature=0.2
)

# 3. Load and Split PDF

def load_and_split_pdf(pdf_path: str):

    loader = PyPDFLoader(pdf_path)

    documents = loader.load()

    if not documents:
        raise ValueError("No text could be extracted from the PDF.")

    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=500,
        chunk_overlap=50
    )

    chunks = text_splitter.split_documents(documents)

    if not chunks:
        raise ValueError("No text chunks were generated from the PDF.")

    return chunks

# 4. Create FAISS Vector Store

def create_vector_store(pdf_path: str, document_id: int):

    chunks = load_and_split_pdf(pdf_path)

    vector_store = FAISS.from_documents(
        documents=chunks,
        embedding=embedding_model
    )

    vector_store_path = Path(FAISS_DIR) / str(document_id)

    vector_store_path.mkdir(
        parents=True,
        exist_ok=True
    )

    vector_store.save_local(str(vector_store_path))

    return {
        "document_id": document_id,
        "total_chunks": len(chunks),
        "vector_store_path": str(vector_store_path)
    }

# 5. Load Existing FAISS Vector Store

def load_vector_store(document_id: int):

    vector_store_path = Path(FAISS_DIR) / str(document_id)

    if not vector_store_path.exists():
        raise FileNotFoundError(
            "FAISS vector store not found for this document."
        )

    vector_store = FAISS.load_local(
        str(vector_store_path),
        embedding_model,
        allow_dangerous_deserialization=True
    )

    return vector_store


# 6. Retrieve Relevant Document Chunks

def retrieve_context(question: str, document_id: int):

    vector_store = load_vector_store(document_id)

    retriever = vector_store.as_retriever(
        search_kwargs={"k": 3}
    )

    relevant_documents = retriever.invoke(question)

    if not relevant_documents:
        return ""

    context = "\n\n".join(
        document.page_content
        for document in relevant_documents
    )

    return context


# 7. Generate Answer Using Gemini

def answer_question(question: str, document_id: int):

    if not question.strip():
        raise ValueError("Question cannot be empty.")

    context = retrieve_context(
        question=question,
        document_id=document_id
    )

    if not context.strip():
        return "The information is not available in the uploaded document."

    prompt = SYSTEM_PROMPT.format(
        context=context,
        question=question
    )

    response = llm.invoke(prompt)

    content = response.content

    # Gemini may return a list of content blocks.
    if isinstance(content, str):
        return content

    if isinstance(content, list):

        text_parts = []

        for block in content:

            if isinstance(block, dict):

                if block.get("type") == "text":
                    text_parts.append(block.get("text", ""))

            elif isinstance(block, str):
                text_parts.append(block)

        return "\n".join(text_parts)

    return str(content)
