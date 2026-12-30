
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.routers.auth import get_current_user
from app import crud, schemas

from app.routers.auth import get_current_user
from app.rag_pipeline import answer_question


# Create chat router
router = APIRouter(
    prefix="/chat",
    tags=["Chat"]
)


# Create conversation API
@router.post("/conversations")
def create_new_conversation(
    conversation: schemas.ConversationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    # Find selected document
    document = crud.get_document_by_id(
        db,
        conversation.document_id
    )

    # Check document ownership
    if not document or document.user_id != current_user.id:

        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    # Create conversation
    new_conversation = crud.create_conversation(
        db=db,
        user_id=current_user.id,
        document_id=document.id,
        title=conversation.title
    )

    return {
        "message": "Conversation created successfully",
        "conversation_id": new_conversation.id,
        "document_id": new_conversation.document_id,
        "title": new_conversation.title
    }



# Ask Question API
@router.post("/ask", response_model=schemas.ChatResponse)
def ask_question(
    chat_request: schemas.ChatRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    # Check whether question is empty
    if not chat_request.question.strip():

        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty"
        )

    # Find conversation
    conversation = crud.get_conversation_by_id(
        db,
        chat_request.conversation_id
    )

    # Check conversation ownership
    if not conversation or conversation.user_id != current_user.id:

        raise HTTPException(
            status_code=404,
            detail="Conversation not found"
        )

    # Get document ID linked to conversation
    document_id = conversation.document_id

    try:

        # Generate answer using RAG pipeline
        answer = answer_question(
            question=chat_request.question,
            document_id=document_id
        )

        # Save user question
        crud.create_chat_message(
            db=db,
            conversation_id=conversation.id,
            role="user",
            content=chat_request.question
        )

        # Save assistant answer
        crud.create_chat_message(
            db=db,
            conversation_id=conversation.id,
            role="assistant",
            content=answer
        )

        return {
            "question": chat_request.question,
            "answer": answer
        }

    except Exception as e:
        print(e)

        raise HTTPException(
            status_code=500,
            detail="Unable to generate an answer. Please try again."
        )



# Get all conversations of current user
@router.get("/conversations")
def get_my_conversations(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    conversations = crud.get_user_conversations(
        db=db,
        user_id=current_user.id
    )

    return {
        "total_conversations": len(conversations),
        "conversations": [
            {
                "id": conversation.id,
                "document_id": conversation.document_id,
                "title": conversation.title,
                "created_at": conversation.created_at
            }
            for conversation in conversations
        ]
    }



# Get messages from a conversation
@router.get("/conversations/{conversation_id}/messages")
def get_chat_history(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    # Find conversation
    conversation = crud.get_conversation_by_id(
        db,
        conversation_id
    )

    # Verify conversation ownership
    if not conversation or conversation.user_id != current_user.id:

        raise HTTPException(
            status_code=404,
            detail="Conversation not found"
        )

    # Retrieve messages
    messages = crud.get_conversation_messages(
        db=db,
        conversation_id=conversation_id
    )

    return {
        "conversation_id": conversation_id,
        "total_messages": len(messages),
        "messages": [
            {
                "id": message.id,
                "role": message.role,
                "content": message.content,
                "created_at": message.created_at
            }
            for message in messages
        ]
    }


