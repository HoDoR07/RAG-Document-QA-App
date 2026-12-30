import shutil
import uuid

from pathlib import Path

from fastapi import (
    APIRouter,
    Depends,
    UploadFile,
    File,
    HTTPException,
    status
)

from sqlalchemy.orm import Session

from app.database import get_db
from app.config import UPLOAD_DIR
from app import crud, schemas
from app.routers.auth import get_current_user
from app.rag_pipeline import create_vector_store
import shutil
from pathlib import Path
from app.config import UPLOAD_DIR, FAISS_DIR





# Create documents router
router = APIRouter(
    prefix="/documents",
    tags=["Documents"]
)


# Maximum upload size: 20 MB
MAX_FILE_SIZE = 20 * 1024 * 1024


# PDF Upload API
@router.post("/upload", response_model=schemas.DocumentResponse)
def upload_pdf(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    # Check file extension
    if Path(file.filename).suffix.lower() != ".pdf":
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed"
        )

    # Read first 5 bytes to check PDF signature
    file_header = file.file.read(5)

    if file_header != b"%PDF-":
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file"
        )

    # Return file pointer to the beginning
    file.file.seek(0)

    # Generate unique filename
    unique_filename = f"{uuid.uuid4()}.pdf"

    file_path = Path(UPLOAD_DIR) / unique_filename

    total_size = 0

    try:

        # Save uploaded PDF
        with open(file_path, "wb") as pdf_file:

            while True:

                chunk = file.file.read(1024 * 1024)

                if not chunk:
                    break

                total_size += len(chunk)

                if total_size > MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="PDF size cannot exceed 20 MB"
                    )

                pdf_file.write(chunk)

        if total_size == 0:
            raise HTTPException(
                status_code=400,
                detail="Uploaded PDF is empty"
            )

        # Save document details in PostgreSQL
        new_document = crud.create_document(
            db=db,
            user_id=current_user.id,
            filename=Path(file.filename).name,
            file_path=str(file_path)
        )

        # Create FAISS vector store
        create_vector_store(
            pdf_path=str(file_path),
            document_id=new_document.id
        )

        return {
            "id": new_document.id,
            "filename": new_document.filename,
            "message": "PDF uploaded and processed successfully"
        }

    except Exception as error:

        # Remove database record if it was created
        if "new_document" in locals():
            db.delete(new_document)
            db.commit()

        # Remove uploaded PDF
        if file_path.exists():
            file_path.unlink()

        # Remove partially created FAISS index
        faiss_path = Path("faiss_index") / str(
            new_document.id
        ) if "new_document" in locals() else None

        if faiss_path and faiss_path.exists():
            shutil.rmtree(faiss_path)

        if isinstance(error, HTTPException):
            raise error

        raise HTTPException(
            status_code=500,
            detail="PDF processing failed"
        )

    finally:
        file.file.close()




# Get all documents uploaded by current user
@router.get("/")
def get_my_documents(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    documents = crud.get_user_documents(
        db=db,
        user_id=current_user.id
    )

    return {
        "total_documents": len(documents),
        "documents": [
            {
                "id": document.id,
                "filename": document.filename,
                "uploaded_at": document.uploaded_at
            }
            for document in documents
        ]
    }


@router.delete("/{document_id}")
def delete_my_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    # Step 1: Find document
    document = crud.get_document_by_id(
        db,
        document_id
    )

    # Step 2: Check document ownership
    if not document or document.user_id != current_user.id:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    # Step 3: Save file paths before deleting database record
    pdf_path = Path(document.file_path)

    vector_store_path = Path(FAISS_DIR) / str(document_id)

    # Step 4: Delete database records first
    crud.delete_document(db, document)

    # Step 5: Delete physical PDF after successful DB commit
    try:
        if pdf_path.exists():
            pdf_path.unlink()

        # Step 6: Delete FAISS index
        if vector_store_path.exists():
            shutil.rmtree(vector_store_path)

    except OSError:
        return {
            "message": "Database records deleted, but file cleanup failed.",
            "document_id": document_id
        }

    return {
        "message": "Document deleted successfully",
        "document_id": document_id
    }