
from sqlalchemy.orm import Session

from app import models
from app import schemas


def create_user(db: Session, user: schemas.UserCreate, hashed_password: str):

    new_user = models.User(
        name=user.name,
        email=user.email,
        hashed_password=hashed_password
    )

    db.add(new_user)

    db.commit()

    db.refresh(new_user)

    return new_user



def get_user_by_email(db: Session, email: str):

    user = db.query(models.User).filter(
        models.User.email == email
    ).first()

    return user



def create_document(
    db: Session,
    user_id: int,
    filename: str,
    file_path: str
):

    new_document = models.Document(
        user_id=user_id,
        filename=filename,
        file_path=file_path
    )

    db.add(new_document)

    db.commit()

    db.refresh(new_document)

    return new_document



def get_user_documents(db: Session, user_id: int):

    documents = db.query(models.Document).filter(
        models.Document.user_id == user_id
    ).all()

    return documents



def create_conversation(
    db: Session,
    user_id: int,
    document_id: int,
    title: str
):

    new_conversation = models.Conversation(
        user_id=user_id,
        document_id=document_id,
        title=title
    )

    db.add(new_conversation)

    db.commit()

    db.refresh(new_conversation)

    return new_conversation



def get_user_conversations(db: Session, user_id: int):

    conversations = db.query(models.Conversation).filter(
        models.Conversation.user_id == user_id
    ).all()

    return conversations



def create_chat_message(
    db: Session,
    conversation_id: int,
    role: str,
    content: str
):

    new_message = models.ChatMessage(
        conversation_id=conversation_id,
        role=role,
        content=content
    )

    db.add(new_message)

    db.commit()

    db.refresh(new_message)

    return new_message



def get_conversation_messages(db: Session, conversation_id: int):

    messages = db.query(models.ChatMessage).filter(
        models.ChatMessage.conversation_id == conversation_id
    ).order_by(
        models.ChatMessage.created_at.asc()
    ).all()

    return messages



def get_user_by_id(db: Session, user_id: int):

    user = db.query(models.User).filter(
        models.User.id == user_id
    ).first()

    return user



def get_document_by_id(db: Session, document_id: int):

    document = db.query(models.Document).filter(
        models.Document.id == document_id
    ).first()

    return document




def get_conversation_by_id(db: Session, conversation_id: int):

    conversation = db.query(models.Conversation).filter(
        models.Conversation.id == conversation_id
    ).first()

    return conversation




def delete_document(db: Session, document):

    try:
        # Step 1: Find conversations linked to document
        conversations = db.query(models.Conversation).filter(
            models.Conversation.document_id == document.id
        ).all()

        # Step 2: Get conversation IDs
        conversation_ids = [
            conversation.id for conversation in conversations
        ]

        # Step 3: Delete related chat messages
        if conversation_ids:
            db.query(models.ChatMessage).filter(
                models.ChatMessage.conversation_id.in_(conversation_ids)
            ).delete(synchronize_session=False)

        # Step 4: Delete related conversations
        db.query(models.Conversation).filter(
            models.Conversation.document_id == document.id
        ).delete(synchronize_session=False)

        # Step 5: Delete document
        db.delete(document)

        # Step 6: Commit all database changes together
        db.commit()

        return True

    except Exception:
        db.rollback()
        raise