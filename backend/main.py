"""FastAPI backend for Sharp 3DGS inference.

For licensing see accompanying LICENSE file.
Copyright (C) 2025 Apple Inc. All Rights Reserved.
"""

from __future__ import annotations

import io
import logging
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response

from sharp.models import PredictorParams, RGBGaussianPredictor, create_predictor
from sharp.utils import io as io_utils
from sharp.utils.gaussians import Gaussians3D, save_ply, unproject_gaussians

logging.basicConfig(level=logging.INFO)
LOGGER = logging.getLogger(__name__)

app = FastAPI(title="Sharp 3DGS API")

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global model state
gaussian_predictor: RGBGaussianPredictor | None = None
device: torch.device | None = None
DEFAULT_MODEL_URL = "https://ml-site.cdn-apple.com/models/sharp/sharp_2572gikvuh.pt"


def initialize_model():
    """Initialize the Sharp model on startup."""
    global gaussian_predictor, device

    LOGGER.info("Initializing Sharp model...")

    # Determine device
    if torch.cuda.is_available():
        device = torch.device("cuda")
    elif torch.mps.is_available():
        device = torch.device("mps")
    else:
        device = torch.device("cpu")
    LOGGER.info(f"Using device: {device}")

    # Load checkpoint
    LOGGER.info(f"Loading checkpoint from {DEFAULT_MODEL_URL}")
    state_dict = torch.hub.load_state_dict_from_url(DEFAULT_MODEL_URL, progress=True)

    # Create and load model
    gaussian_predictor = create_predictor(PredictorParams())
    gaussian_predictor.load_state_dict(state_dict)
    gaussian_predictor.eval()
    gaussian_predictor.to(device)

    LOGGER.info("Model initialized successfully")


@app.on_event("startup")
async def startup_event():
    """Initialize model on startup."""
    initialize_model()


@app.get("/health")
async def health():
    """Health check endpoint."""
    return {"status": "ok", "model_loaded": gaussian_predictor is not None}


@app.post("/predict")
async def predict(image: UploadFile = File(...)):
    """Predict 3D Gaussians from an uploaded image."""
    if gaussian_predictor is None or device is None:
        raise HTTPException(status_code=503, detail="Model not initialized")

    # Validate file type
    if not any(
        image.filename.lower().endswith(ext)
        for ext in [".jpg", ".jpeg", ".png", ".heic", ".webp"]
    ):
        raise HTTPException(status_code=400, detail="Unsupported image format")

    try:
        # Read image into memory
        image_bytes = await image.read()
        image_path = Path(f"/tmp/{image.filename}")
        image_path.write_bytes(image_bytes)

        # Load image using Sharp's IO utilities
        image_array, _, f_px = io_utils.load_rgb(image_path)
        height, width = image_array.shape[:2]

        # Run prediction
        gaussians = predict_image(gaussian_predictor, image_array, f_px, device)

        # Save to temporary PLY file
        output_path = Path(f"/tmp/{image_path.stem}.ply")
        save_ply(gaussians, f_px, (height, width), output_path)

        # Read PLY file and return as response
        ply_bytes = output_path.read_bytes()

        # Clean up temporary files
        image_path.unlink()
        output_path.unlink()

        # Return file with appropriate headers
        return Response(
            content=ply_bytes,
            media_type="application/octet-stream",
            headers={
                "Content-Disposition": f'attachment; filename="{image_path.stem}.ply"'
            },
        )

    except Exception as e:
        LOGGER.exception("Error during prediction")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")


@torch.no_grad()
def predict_image(
    predictor: RGBGaussianPredictor,
    image: np.ndarray,
    f_px: float,
    device: torch.device,
) -> Gaussians3D:
    """Predict Gaussians from an image."""
    internal_shape = (1536, 1536)

    LOGGER.info("Running preprocessing.")
    image_pt = (
        torch.from_numpy(image.copy()).float().to(device).permute(2, 0, 1) / 255.0
    )
    _, height, width = image_pt.shape
    disparity_factor = torch.tensor([f_px / width]).float().to(device)

    image_resized_pt = F.interpolate(
        image_pt[None],
        size=(internal_shape[1], internal_shape[0]),
        mode="bilinear",
        align_corners=True,
    )

    # Predict Gaussians in the NDC space.
    LOGGER.info("Running inference.")
    gaussians_ndc = predictor(image_resized_pt, disparity_factor)

    LOGGER.info("Running postprocessing.")
    intrinsics = (
        torch.tensor(
            [
                [f_px, 0, width / 2, 0],
                [0, f_px, height / 2, 0],
                [0, 0, 1, 0],
                [0, 0, 0, 1],
            ]
        )
        .float()
        .to(device)
    )
    intrinsics_resized = intrinsics.clone()
    intrinsics_resized[0] *= internal_shape[0] / width
    intrinsics_resized[1] *= internal_shape[1] / height

    # Convert Gaussians to metrics space.
    gaussians = unproject_gaussians(
        gaussians_ndc, torch.eye(4).to(device), intrinsics_resized, internal_shape
    )

    return gaussians
