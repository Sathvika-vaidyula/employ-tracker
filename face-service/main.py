
from pathlib import Path

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware

import cv2
import numpy as np


app = FastAPI(title="Employee Face Verification API")


# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Model paths
MODEL_DIR = Path(__file__).resolve().parent / "models"

DETECTION_MODEL = MODEL_DIR / "face_detection_yunet_2023mar.onnx"
RECOGNITION_MODEL = MODEL_DIR / "face_recognition_sface_2021dec.onnx"

if not DETECTION_MODEL.exists() or not RECOGNITION_MODEL.exists():
    raise FileNotFoundError("Face model files are missing from models folder.")


# Initialize YuNet and SFace
detector = cv2.FaceDetectorYN_create(
    str(DETECTION_MODEL),
    "",
    (320, 320),
    0.7,
    0.3,
    5000,
)

recognizer = cv2.FaceRecognizerSF_create(
    str(RECOGNITION_MODEL),
    "",
)


# Home
@app.get("/")
def home():
    return {
        "message": "Face Verification Service is running!"
    }


# Health
@app.get("/health")
def health():
    return {
        "status": "healthy",
        "opencv_version": cv2.__version__,
        "numpy_version": np.__version__,
    }


# Read uploaded image
async def read_image(file: UploadFile):

    image_bytes = await file.read()

    print("\n--- IMAGE DEBUG ---")
    print("Filename:", file.filename)
    print("Content type:", file.content_type)
    print("Bytes type:", type(image_bytes))
    print("Bytes length:", len(image_bytes))
    print("NumPy version:", np.__version__)
    print("OpenCV version:", cv2.__version__)

    if not image_bytes:
        raise HTTPException(
            status_code=400,
            detail="Uploaded image is empty."
        )

    try:
        image_array = np.frombuffer(
            image_bytes,
            dtype=np.uint8
        )

        image_array = np.ascontiguousarray(image_array)

        print("Array type:", type(image_array))
        print("Array dtype:", image_array.dtype)
        print("Array shape:", image_array.shape)
        print("Array contiguous:", image_array.flags["C_CONTIGUOUS"])

        # Verify that OpenCV receives a NumPy array
        if not isinstance(image_array, np.ndarray):
            raise HTTPException(
                status_code=500,
                detail="Image conversion did not produce a NumPy array."
            )

        image = cv2.imdecode(
            image_array,
            cv2.IMREAD_COLOR
        )

    except cv2.error as error:
        print("OpenCV decoding error:", error)

        raise HTTPException(
            status_code=400,
            detail=f"OpenCV image decoding failed: {str(error)}"
        )

    except Exception as error:
        print("Image processing error:", repr(error))

        raise HTTPException(
            status_code=400,
            detail=f"Image processing failed: {str(error)}"
        )

    if image is None:
        raise HTTPException(
            status_code=400,
            detail="Invalid image. Please capture another image."
        )

    print("Decoded image shape:", image.shape)
    print("--- IMAGE DEBUG COMPLETE ---\n")

    return image


# Face detection and embedding
def get_face_embedding(image):

    height, width = image.shape[:2]

    detector.setInputSize((width, height))

    _, faces = detector.detect(image)

    if faces is None or len(faces) == 0:
        raise HTTPException(
            status_code=400,
            detail="No face detected. Position your face clearly."
        )

    if len(faces) > 1:
        raise HTTPException(
            status_code=400,
            detail="Multiple faces detected. Only one person should be visible."
        )

    aligned_face = recognizer.alignCrop(
        image,
        faces[0]
    )

    embedding = recognizer.feature(aligned_face)

    if embedding is None:
        raise HTTPException(
            status_code=400,
            detail="Unable to generate face embedding."
        )

    return embedding.flatten()


# Detect face
@app.post("/detect-face")
async def detect_face(file: UploadFile = File(...)):

    image = await read_image(file)

    get_face_embedding(image)

    return {
        "success": True,
        "message": "Face detected successfully",
        "faces_detected": 1,
    }


# Generate face embedding
@app.post("/face-embedding")
async def face_embedding(file: UploadFile = File(...)):

    image = await read_image(file)

    embedding = get_face_embedding(image)

    return {
        "success": True,
        "message": "Face embedding generated successfully",
        "embedding": embedding.tolist(),
    }


# Compare two faces
@app.post("/compare-faces")
async def compare_faces(
    first_image: UploadFile = File(...),
    second_image: UploadFile = File(...),
):

    image1 = await read_image(first_image)
    image2 = await read_image(second_image)

    embedding1 = get_face_embedding(image1)
    embedding2 = get_face_embedding(image2)

    norm1 = np.linalg.norm(embedding1)
    norm2 = np.linalg.norm(embedding2)

    if norm1 == 0 or norm2 == 0:
        raise HTTPException(
            status_code=400,
            detail="Invalid face embeddings."
        )

    similarity = float(
        np.dot(embedding1, embedding2) / (norm1 * norm2)
    )

    return {
        "success": True,
        "similarity": similarity,
        "message": "Face comparison completed",
    }
