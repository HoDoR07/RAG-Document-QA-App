
from pwdlib import PasswordHash
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app import schemas, crud
from datetime import datetime, timedelta, timezone

import jwt

from jwt.exceptions import InvalidTokenError

from fastapi.security import OAuth2PasswordBearer

from app.config import (
    JWT_SECRET_KEY,
    JWT_ALGORITHM,
    ACCESS_TOKEN_EXPIRE_MINUTES
)
from fastapi.security import OAuth2PasswordRequestForm




# Create password hashing object
password_hash = PasswordHash.recommended()


# Convert plain password into a secure hash
def hash_password(password: str):

    hashed_password = password_hash.hash(password)

    return hashed_password


# Verify entered password
def verify_password(plain_password: str, hashed_password: str):

    is_valid = password_hash.verify(
        plain_password,
        hashed_password
    )

    return is_valid




# Create authentication router
router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


# User Registration API
@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_user(
    user: schemas.UserCreate,
    db: Session = Depends(get_db)
):

    # Check whether email already exists
    existing_user = crud.get_user_by_email(
        db,
        user.email
    )

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    # Hash the password
    hashed_password = hash_password(user.password)

    # Save user in database
    new_user = crud.create_user(
        db,
        user,
        hashed_password
    )

    return {
        "message": "User registered successfully",
        "user_id": new_user.id,
        "name": new_user.name,
        "email": new_user.email
    }


# Check JWT secret key
if not JWT_SECRET_KEY:
    raise ValueError("JWT_SECRET_KEY is missing from .env")


# Token URL
oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/auth/login"
)


# Generate JWT access token
def create_access_token(user_id: int):

    expiration_time = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    token_data = {
        "sub": str(user_id),
        "exp": expiration_time
    }

    token = jwt.encode(
        token_data,
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM
    )

    return token

# User Login API

# User Login API
@router.post("/login")
def login_user(
    user: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):

    # Find user by email
    existing_user = crud.get_user_by_email(
        db,
        user.username
    )

    # Verify email and password
    if not existing_user or not verify_password(
        user.password,
        existing_user.hashed_password
    ):

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # Generate JWT access token
    access_token = create_access_token(
        existing_user.id
    )

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


# Verify JWT and identify current user
def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
):

    try:

        # Decode and verify JWT
        payload = jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM]
        )

        # Get user ID from token
        user_id = int(payload.get("sub"))

    except (InvalidTokenError, TypeError, ValueError):

        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"}
        )

    # Find user in database
    current_user = crud.get_user_by_id(
        db,
        user_id
    )

    if current_user is None:

        raise HTTPException(
            status_code=401,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"}
        )

    return current_user



# Get current logged-in user's profile
@router.get("/me")
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email
    }
