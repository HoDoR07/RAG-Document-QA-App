
import os
from pathlib import Path

from dotenv import load_dotenv


# Get the main project directory
BASE_DIR = Path(__file__).resolve().parent.parent


# Load environment variables from .env
load_dotenv(BASE_DIR / ".env")


# Gemini API Key
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")


# Project directories
UPLOAD_DIR = BASE_DIR / "uploads"

FAISS_DIR = BASE_DIR / "faiss_index"


# Create directories if they do not exist
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

FAISS_DIR.mkdir(parents=True, exist_ok=True)


# PostgreSQL connection URL
DATABASE_URL = os.getenv("DATABASE_URL")

# JWT Authentication Settings
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")

JWT_ALGORITHM = "HS256"

ACCESS_TOKEN_EXPIRE_MINUTES = 30