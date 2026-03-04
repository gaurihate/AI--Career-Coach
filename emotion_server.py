# emotion_server.py
# Place this file at: C:\Users\HP\Desktop\ai-career-coach\emotion_server.py
# Run it with: python emotion_server.py
#
# Install deps once:
#   pip install flask flask-cors opencv-python tensorflow numpy

from flask import Flask, request, jsonify
from flask_cors import CORS
from tensorflow.keras.models import load_model
import numpy as np
import cv2
import base64
import re

app = Flask(__name__)
CORS(app)  # Allow Next.js (localhost:3000) to call this

# --- Load your model once at startup ---
MODEL_PATH = r'C:\Users\HP\aicareercoach\archive (2)\best_emotion_model_v3.h5'
EMOTION_LABELS = ["Angry", "Disgust", "Fear", "Happy", "Sad", "Surprise", "Neutral"]
IMAGE_SIZE = 48

print("Loading emotion model...")
try:
    model = load_model(MODEL_PATH, compile=False)
    print("Model loaded successfully!")
except Exception as e:
    print(f"ERROR loading model: {e}")
    model = None


@app.route('/health', methods=['GET'])
def health():
    """Quick check — visit http://localhost:5000/health in browser to confirm running"""
    return jsonify({
        "status": "ok",
        "model_loaded": model is not None
    })


@app.route('/analyze', methods=['POST'])
def analyze():
    """
    Accepts a base64 image frame from the browser webcam.
    Returns predicted emotion + confidence + all 7 scores.
    """
    if model is None:
        return jsonify({"error": "Model not loaded"}), 500

    try:
        data = request.get_json()
        if not data or 'image' not in data:
            return jsonify({"error": "No image provided"}), 400

        # Decode base64 image
        # Format: "data:image/jpeg;base64,/9j/4AAQ..."
        image_data = data['image']
        if ',' in image_data:
            image_data = image_data.split(',')[1]

        img_bytes = base64.b64decode(image_data)
        img_array = np.frombuffer(img_bytes, dtype=np.uint8)
        frame = cv2.imdecode(img_array, cv2.IMREAD_COLOR)

        if frame is None:
            return jsonify({"error": "Could not decode image"}), 400

        # Preprocessing — exactly matches your main.py
        gray_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

        # Detect face
        cascade_path = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        face_cascade = cv2.CascadeClassifier(cascade_path)
        faces = face_cascade.detectMultiScale(
            gray_frame,
            scaleFactor=1.1,
            minNeighbors=5,
            minSize=(30, 30),
            flags=cv2.CASCADE_SCALE_IMAGE
        )

        if len(faces) == 0:
            # No face detected — return neutral with low confidence
            return jsonify({
                "emotion": "Neutral",
                "confidence": 0,
                "all_scores": {label: 0 for label in EMOTION_LABELS},
                "face_detected": False
            })

        # Use the largest face
        largest_face = max(faces, key=lambda f: f[2] * f[3])
        x, y, w, h = largest_face

        roi_gray = gray_frame[y:y + h, x:x + w]
        roi = cv2.resize(roi_gray, (IMAGE_SIZE, IMAGE_SIZE), interpolation=cv2.INTER_AREA)
        roi = roi.astype('float32') / 255.0
        roi = np.expand_dims(roi, axis=0)   # (1, 48, 48)
        roi = np.expand_dims(roi, axis=-1)  # (1, 48, 48, 1)

        # Predict
        prediction = model.predict(roi, verbose=0)[0]
        predicted_index = int(np.argmax(prediction))
        predicted_emotion = EMOTION_LABELS[predicted_index]
        confidence = int(round(float(prediction[predicted_index]) * 100))

        all_scores = {
            EMOTION_LABELS[i]: int(round(float(prediction[i]) * 100))
            for i in range(len(EMOTION_LABELS))
        }

        return jsonify({
            "emotion": predicted_emotion,
            "confidence": confidence,
            "all_scores": all_scores,
            "face_detected": True,
            "face_box": {"x": int(x), "y": int(y), "w": int(w), "h": int(h)}
        })

    except Exception as e:
        print(f"Analysis error: {e}")
        return jsonify({"error": str(e)}), 500


if __name__ == '__main__':
    print("Starting Flask emotion server on http://localhost:5000")
    print("Test it: http://localhost:5000/health")
    app.run(host='0.0.0.0', port=5000, debug=False)