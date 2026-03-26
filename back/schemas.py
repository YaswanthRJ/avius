from pydantic import BaseModel

# This model will be used to accept user data from the client (no hashing)
class UserCreate(BaseModel):
    name: str
    password: str  # Plain text password

class UserResponse(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True


# Token model for authentication
class Token(BaseModel):
    access_token: str
    token_type: str
