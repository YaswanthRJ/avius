from sqlalchemy import Column, Integer, String
from sqlalchemy.ext.declarative import declarative_base

Base = declarative_base()

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(45), unique=True, nullable=False)
    password = Column(String(45), nullable=False)  # Store plain text password (no hashing)
