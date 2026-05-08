from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import tensorflow as tf
import numpy as np
from PIL import Image
import io
import os
import cv2
import base64


# Backend
# cd C:\Users\Ucer\cardio-megaly
# .\env311\Scripts\activate
# cd backend
# python -m uvicorn api:app

# Frontend
# cd C:\Users\Ucer\cardio-megaly\frontend\cardio-megaly-ui
# npm run dev


# CONFIG

IMG_SIZE = 160
MODEL_PATH = "model/model_cardiomegaly_transfer_finetuned.keras"


# OOP: Base Model (Abstraction)

class BaseModelService:
    def preprocess(self, image_bytes):
        raise NotImplementedError

    def predict(self, image_array):
        raise NotImplementedError


# OOP: Cardiomegaly Model

class CardiomegalyModel(BaseModelService):
    def __init__(self, model_path):
        if not os.path.exists(model_path):
            raise FileNotFoundError(f"Model tidak ditemukan di path: {model_path}")

        self.model = tf.keras.models.load_model(model_path)
        self.last_conv_layer = self._get_last_conv_layer()

    # Encapsulation
    def _get_last_conv_layer(self):
        for layer in reversed(self.model.layers):
            if isinstance(layer, tf.keras.layers.Conv2D):
                print("Last Conv Layer:", layer.name)
                return layer.name

        raise ValueError("Tidak ditemukan layer Conv2D untuk Grad-CAM.")

    def preprocess(self, image_bytes):
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        image = image.resize((IMG_SIZE, IMG_SIZE))

        image_array = np.array(image, dtype=np.float32) / 255.0
        image_array = np.expand_dims(image_array, axis=0)

        return image, image_array

    # Polymorphism
    # Polymorphism pada sistem ini adalah penggunaan fungsi predict()
    # tetapi dapat menghasilkan output yang berbeda tergantung model yang digunakan dalam sistem
    def predict(self, image_array):
        prediction = self.model.predict(image_array, verbose=0)
        raw_score = float(np.ravel(prediction)[0])
        print("Raw score:", raw_score)

        if raw_score >= 0.5:
            result = "Normal"
            confidence = raw_score
        else:
            result = "Cardiomegaly"
            confidence = 1 - raw_score

        return result, confidence

    def generate_gradcam(self, image_array, image):
        grad_model = tf.keras.models.Model(
            inputs=self.model.inputs,
            outputs=[
                self.model.get_layer(self.last_conv_layer).output,
                self.model.output
            ]
        )

        with tf.GradientTape() as tape:
            conv_outputs, predictions = grad_model(image_array)
            loss = tf.reshape(predictions, (-1,))

        grads = tape.gradient(loss, conv_outputs)

        if grads is None:
            raise ValueError("Grad-CAM gagal dibuat karena gradient tidak tersedia.")

        pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))

        conv_outputs = conv_outputs[0]
        heatmap = conv_outputs @ pooled_grads[..., tf.newaxis]
        heatmap = tf.squeeze(heatmap)

        heatmap = np.maximum(heatmap, 0)
        heatmap = heatmap / (tf.math.reduce_max(heatmap) + 1e-8)

        heatmap = cv2.resize(heatmap.numpy(), (IMG_SIZE, IMG_SIZE))
        heatmap = np.uint8(255 * heatmap)
        heatmap_color = cv2.applyColorMap(heatmap, cv2.COLORMAP_JET)

        original_img = np.array(image)
        original_img = cv2.cvtColor(original_img, cv2.COLOR_RGB2BGR)

        superimposed_img = cv2.addWeighted(original_img, 0.6, heatmap_color, 0.4, 0)

        _, buffer = cv2.imencode(".png", superimposed_img)
        gradcam_base64 = base64.b64encode(buffer).decode("utf-8")

        return f"data:image/png;base64,{gradcam_base64}"


# Validasi sederhana apakah gambar kemungkinan X-ray
def is_likely_xray(image):
    image_small = image.resize((160, 160)).convert("RGB")
    arr = np.array(image_small, dtype=np.float32)

    r = arr[:, :, 0]
    g = arr[:, :, 1]
    b = arr[:, :, 2]

    color_diff = (
        np.mean(np.abs(r - g)) +
        np.mean(np.abs(g - b)) +
        np.mean(np.abs(r - b))
    )

    brightness = np.mean(arr)

    if color_diff > 18:
        return False

    if brightness < 20 or brightness > 235:
        return False

    return True


# INIT APP

app = FastAPI(title="CardioVision AI API")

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


# Inheritance + Encapsulation
model_service = CardiomegalyModel(MODEL_PATH)


# ROUTES

@app.get("/")
def home():
    return {
        "message": "CardioVision AI API jalan",
        "model_loaded": True,
    }


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    try:
        if not file.content_type or not file.content_type.startswith("image/"):
            raise HTTPException(status_code=400, detail="File harus berupa gambar.")

        image_bytes = await file.read()

        image_original = Image.open(io.BytesIO(image_bytes)).convert("RGB")

        if not is_likely_xray(image_original):
            raise HTTPException(
                status_code=400,
                detail="Gambar bukan X-ray. Silakan upload gambar X-ray dada."
            )

        # OOP usage
        image, image_array = model_service.preprocess(image_bytes)

        result, confidence = model_service.predict(image_array)

        gradcam = model_service.generate_gradcam(image_array, image)

        return {
            "result": result,
            "prediction": result,
            "confidence": confidence,
            "gradcam": gradcam,
            "description": (
                "AI mendeteksi indikasi pembesaran jantung."
                if result == "Cardiomegaly"
                else "AI tidak mendeteksi indikasi kuat."
            ),
            "recommendation": (
                "Disarankan pemeriksaan lanjutan."
                if result == "Cardiomegaly"
                else "Tetap konsultasi jika ada gejala."
            ),
        }

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Gagal memproses gambar: {str(e)}"
        )
