
from fastapi import FastAPI, File, UploadFile, Depends, HTTPException, status
import torch
import torch.nn as nn
import torchvision.transforms as transforms
from torchvision import models
from PIL import Image
import io
import librosa
import numpy as np
import matplotlib.pyplot as plt
import os
import noisereduce as nr
import soundfile as sf
import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from database import get_db
from models import User
from schemas import UserCreate
from datetime import timedelta, datetime
from jose import JWTError, jwt
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

# JWT Secret & Config
SECRET_KEY = "0b73f308e7bd22c31a447e47db7e1f9f033bc8a72a2e3a93397ea1fc3eb1ad31"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

app = FastAPI()

# CORS for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Update with your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# JWT Token Schema
class Token(BaseModel):
    access_token: str
    token_type: str

# JWT Token Generator
def create_access_token(data: dict, expires_delta: timedelta):
    to_encode = data.copy()
    expire = datetime.utcnow() + expires_delta
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

# Load Image Classification Model (ShuffleNet)
image_model = models.shufflenet_v2_x1_0(pretrained=False)
num_image_classes = 25
image_model.fc = nn.Linear(1024, num_image_classes)
image_model.load_state_dict(torch.load("models/model_image_state.pth", map_location=torch.device('cpu')))
image_model.eval()

# Image Class Labels
image_classes = {
    0: 'Asian-Green-Bee-Eater', 1: 'Brown-Headed-Barbet', 2: 'Cattle-Egret', 3: 'Common-Kingfisher',
    4: 'Common-Myna', 5: 'Common-Rosefinch', 6: 'Common-Tailorbird', 7: 'Coppersmith-Barbet',
    8: 'Forest-Wagtail', 9: 'Gray-Wagtail', 10: 'Hoopoe', 11: 'House-Crow', 12: 'Indian-Grey-Hornbill',
    13: 'Indian-Peacock', 14: 'Indian-Pitta', 15: 'Indian-Roller', 16: 'Jungle-Babbler',
    17: 'Northern-Lapwing', 18: 'Red-Wattled-Lapwing', 19: 'Ruddy-Shelduck', 20: 'Rufous-Treepie',
    21: 'Sarus-Crane', 22: 'White-Breasted-Kingfisher', 23: 'White-Breasted-Waterhen', 24: 'White-Wagtail'
}

# Image Preprocessing
image_preprocess = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])

# Load Audio Classification Model (ShuffleNet)
audio_model = models.shufflenet_v2_x2_0(pretrained=False)
num_audio_classes = 15
audio_model.fc = nn.Linear(audio_model.fc.in_features, num_audio_classes)
audio_model.load_state_dict(torch.load("models/model_audio_state.pth", map_location=torch.device('cpu')))
audio_model.eval()

# Audio Class Labels
audio_classes = {
    0: 'Asian_koel', 1: 'Black_kite', 2: 'Common_Hawk-Cuckoo', 3: 'Common_Tailorbird',
    4: 'Coppersmith_Barbet_pr', 5: 'Greater_Coucal', 6: 'House_Crow', 7: 'Indian_Cuckoo',
    8: 'Indian_Peafowl', 9: 'Jungle_Babbler', 10: 'Pied_Bush_Chat', 11: 'Red_junglefowl',
    12: 'Rose-Ringed_Parakeet', 13: 'Throated_Kingfisher_pr', 14: 'White_breasted_Waterhen'
}

# Spectrogram Transform
spectrogram_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.Lambda(lambda x: x.convert('RGB')),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])

# Generate Spectrogram
def create_spectrogram(audio_data, sr, img_size=(224, 224)):
    S = librosa.feature.melspectrogram(y=audio_data, sr=sr)
    S_dB = librosa.power_to_db(S, ref=np.max)
    
    plt.figure(figsize=(img_size[0] / 100, img_size[1] / 100))
    librosa.display.specshow(S_dB, sr=sr, cmap='magma')
    plt.axis('off')
    plt.tight_layout(pad=0)

    buf = io.BytesIO()
    plt.savefig(buf, format='png', bbox_inches='tight', pad_inches=0)
    buf.seek(0)
    plt.close()

    return Image.open(buf).convert('RGB')

# Process Audio into Chunks
def preprocess_audio(audio_data, sr, target_duration=15):
    audio_data = audio_data / np.max(np.abs(audio_data))
    audio_data = nr.reduce_noise(y=audio_data, sr=sr)
    audio_data, _ = librosa.effects.trim(audio_data, top_db=30)
    
    target_samples = target_duration * sr
    audio_length = len(audio_data)

    if audio_length < target_samples:
        return [np.pad(audio_data, (0, target_samples - audio_length), mode='constant')]
    
    return [audio_data[i:i+target_samples] for i in range(0, audio_length, target_samples)]

# Image Prediction Endpoint
@app.post("/predict_image")
async def predict_image(file: UploadFile = File(...)):
    image_data = await file.read()
    image = Image.open(io.BytesIO(image_data)).convert('RGB')
    input_tensor = image_preprocess(image).unsqueeze(0)

    with torch.no_grad():
        output = image_model(input_tensor)
        _, predicted_class = torch.max(output, 1)

    return {"predicted_class": image_classes[predicted_class.item()]}

# Audio Prediction Endpoint
@app.post("/predict_audio")
async def predict_audio(file: UploadFile = File(...)):
    temp_audio_path = f"temp_{uuid.uuid4().hex}.wav"

    try:
        with open(temp_audio_path, "wb") as buffer:
            buffer.write(await file.read())

        audio_data, sr = librosa.load(temp_audio_path, sr=16000)
        chunks = preprocess_audio(audio_data, sr)

        predictions = []
        for chunk in chunks:
            spectrogram_image = create_spectrogram(chunk, sr)
            input_tensor = spectrogram_transform(spectrogram_image).unsqueeze(0)

            with torch.no_grad():
                output = audio_model(input_tensor)
                _, predicted_class = torch.max(output, 1)

            predictions.append(predicted_class.item())

        final_prediction = max(set(predictions), key=predictions.count)
        return {"predicted_class": audio_classes[final_prediction]}

    finally:
        os.remove(temp_audio_path)

@app.post("/register")
async def register(user_data: UserCreate, db: AsyncSession = Depends(get_db)):
    async with db as session:
        result = await session.execute(select(User).filter(User.name == user_data.name))
        if result.scalars().first():
            raise HTTPException(status_code=400, detail="Username taken")

        session.add(User(name=user_data.name, password=user_data.password))
        await session.commit()
        return {"message": "User registered"}

@app.post("/login", response_model=Token)
async def login(user_data: UserCreate, db: AsyncSession = Depends(get_db)):
    async with db as session:
        user = await session.execute(select(User).filter(User.name == user_data.name))
        db_user = user.scalars().first()  # Extract the actual user object
        if not db_user or db_user.password != user_data.password:
            raise HTTPException(status_code=401, detail="Invalid credentials")

        token = create_access_token({"sub": user_data.name}, timedelta(minutes=60))
        return {"access_token": token, "token_type": "bearer"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
# from fastapi import FastAPI, Depends, HTTPException, status
# from sqlalchemy.ext.asyncio import AsyncSession
# from sqlalchemy.future import select
# from database import get_db
# from models import User
# from schemas import UserCreate
# from fastapi.middleware.cors import CORSMiddleware
# from datetime import timedelta, datetime
# from jose import JWTError, jwt
# from pydantic import BaseModel

# # Secret key for JWT (Change this in production)
# SECRET_KEY = "0b73f308e7bd22c31a447e47db7e1f9f033bc8a72a2e3a93397ea1fc3eb1ad31"
# ALGORITHM = "HS256"
# ACCESS_TOKEN_EXPIRE_MINUTES = 60

# app = FastAPI()

# # Allow frontend requests from localhost:5173
# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["http://localhost:5173"],  # Update this with your frontend URL
#     allow_credentials=True,
#     allow_methods=["*"],  # Allows all HTTP methods (GET, POST, etc.)
#     allow_headers=["*"],  # Allows all headers
# )

# class Token(BaseModel):
#     access_token: str
#     token_type: str

# def create_access_token(data: dict, expires_delta: timedelta):
#     """Generates a JWT access token."""
#     to_encode = data.copy()
#     expire = datetime.utcnow() + expires_delta
#     to_encode.update({"exp": expire})
#     encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
#     return encoded_jwt

# @app.post("/register")
# async def register(user_data: UserCreate, db: AsyncSession = Depends(get_db)):
#     async with db as session:
#         # Check if user exists
#         result = await session.execute(select(User).filter(User.name == user_data.name))
#         existing_user = result.scalars().first()
#         if existing_user:
#             raise HTTPException(status_code=400, detail="Username already taken")
        
#         # Store password in plain text (not secure)
#         new_user = User(name=user_data.name, password=user_data.password)
#         session.add(new_user)
#         await session.commit()
#         await session.refresh(new_user)

#         return {"message": "User registered successfully"}

# @app.post("/login", response_model=Token)
# async def login(user_data: UserCreate, db: AsyncSession = Depends(get_db)):
#     async with db as session:
#         result = await session.execute(select(User).filter(User.name == user_data.name))
#         user = result.scalars().first()

#         # Check if user exists and compare passwords directly
#         if not user or user.password != user_data.password:
#             raise HTTPException(status_code=401, detail="Invalid credentials")

#         # Generate JWT token
#         access_token = create_access_token(data={"sub": user.name}, expires_delta=timedelta(minutes=60))
#         return {"access_token": access_token, "token_type": "bearer"}
