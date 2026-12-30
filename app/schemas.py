
from pydantic import BaseModel, EmailStr


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str



class UserLogin(BaseModel):
    email: EmailStr
    password: str


class DocumentResponse(BaseModel):
    id: int
    filename: str
    message: str



class ChatRequest(BaseModel):
    conversation_id: int
    question: str



class ChatResponse(BaseModel):
    question: str
    answer: str



class ConversationCreate(BaseModel):
    document_id: int
    title: str
