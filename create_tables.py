
from app.database import engine, Base

# Import models so SQLAlchemy knows about them
from app.models import User, Document, Conversation, ChatMessage


# Create all database tables
Base.metadata.create_all(bind=engine)

print("All database tables created successfully!")
