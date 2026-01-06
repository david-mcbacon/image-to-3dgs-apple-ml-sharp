#!/bin/bash
# Script to run the backend natively on macOS (outside Docker)
# This allows MPS/GPU acceleration on Apple Silicon

set -e  # Exit on error

# Get the directory of this script
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

# Change to project root
cd "$PROJECT_ROOT"

# Check if we're on macOS
if [[ "$OSTYPE" != "darwin"* ]]; then
    echo "⚠️  Warning: This script is designed for macOS. GPU acceleration may not work."
fi

# =============================================================================
# MINICONDA INSTALLATION CHECK
# =============================================================================

MINICONDA_PATH="$HOME/miniconda3"
CONDA_BIN="$MINICONDA_PATH/bin/conda"

install_miniconda() {
    echo "=============================================="
    echo "Miniconda not found. Installing Miniconda..."
    echo "=============================================="
    
    # Create directory
    mkdir -p "$MINICONDA_PATH"
    
    # Detect architecture and download appropriate installer
    ARCH=$(uname -m)
    if [[ "$ARCH" == "arm64" ]]; then
        echo "Detected Apple Silicon (ARM64)"
        MINICONDA_URL="https://repo.anaconda.com/miniconda/Miniconda3-latest-MacOSX-arm64.sh"
    else
        echo "Detected Intel (x86_64)"
        MINICONDA_URL="https://repo.anaconda.com/miniconda/Miniconda3-latest-MacOSX-x86_64.sh"
    fi
    
    echo "Downloading Miniconda from: $MINICONDA_URL"
    curl -fsSL "$MINICONDA_URL" -o "$MINICONDA_PATH/miniconda.sh"
    
    echo "Installing Miniconda..."
    bash "$MINICONDA_PATH/miniconda.sh" -b -u -p "$MINICONDA_PATH"
    
    echo "Cleaning up installer..."
    rm -rf "$MINICONDA_PATH/miniconda.sh"
    
    echo "Initializing Conda for zsh..."
    "$CONDA_BIN" init zsh
    
    echo ""
    echo "=============================================="
    echo "Miniconda installed successfully!"
    echo "=============================================="
    echo ""
}

# Check if conda is installed
if ! command -v conda &> /dev/null && [[ ! -f "$CONDA_BIN" ]]; then
    echo "⚠️  Conda not found - installing Miniconda..."
    install_miniconda
else
    echo "✅ Conda found"
fi

# Source conda for this session
if [[ -f "$MINICONDA_PATH/etc/profile.d/conda.sh" ]]; then
    source "$MINICONDA_PATH/etc/profile.d/conda.sh"
elif command -v conda &> /dev/null; then
    source "$(conda info --base)/etc/profile.d/conda.sh"
else
    echo "Error: Could not find conda installation."
    exit 1
fi

# =============================================================================
# SHARP ENVIRONMENT SETUP
# =============================================================================

SHARP_ENV="sharp"

create_sharp_environment() {
    echo "=============================================="
    echo "Creating '$SHARP_ENV' conda environment..."
    echo "=============================================="
    
    # Create environment with Python 3.13
    conda create -n "$SHARP_ENV" python=3.13 -y
    
    echo "'$SHARP_ENV' environment created successfully!"
    echo ""
}

install_requirements() {
    echo "=============================================="
    echo "Installing requirements in '$SHARP_ENV' environment..."
    echo "=============================================="
    
    # Activate the environment
    conda activate "$SHARP_ENV"
    
    # Install requirements
    if [[ -f "$PROJECT_ROOT/cli/requirements.txt" ]]; then
        pip install -r "$PROJECT_ROOT/cli/requirements.txt"
    else
        echo "Warning: requirements.txt not found at $PROJECT_ROOT/cli"
        echo "Installing basic dependencies..."
        pip install fastapi uvicorn python-multipart
    fi
    
    # Install the package in editable mode
    if [[ -f "$PROJECT_ROOT/cli/pyproject.toml" ]] || [[ -f "$PROJECT_ROOT/cli/setup.py" ]]; then
        pip install -e "$PROJECT_ROOT"
    fi
    
    echo ""
    echo "Requirements installed successfully!"
    echo ""
}

# Check if sharp environment exists
if ! conda env list | grep -q "^$SHARP_ENV "; then
    echo "⚠️  '$SHARP_ENV' environment not found - creating..."
    create_sharp_environment
    install_requirements
else
    echo "✅ '$SHARP_ENV' environment found"
fi

# =============================================================================
# ACTIVATE ENVIRONMENT AND RUN SERVER
# =============================================================================

# Activate sharp environment
echo "ℹ️  Activating '$SHARP_ENV' environment..."
conda activate "$SHARP_ENV"
echo "ℹ️  Using conda environment: $CONDA_DEFAULT_ENV"
PYTHON_CMD="python"

# Verify sharp is installed
if ! $PYTHON_CMD -c "import sharp" 2>/dev/null; then
    echo "⚠️  'sharp' module not found - installing requirements..."
    install_requirements
else
    echo "✅ Sharp module found"
fi

# Quick check if sharp CLI is available
if command -v sharp &> /dev/null; then
    echo "✅ Sharp CLI available"
else
    echo "ℹ️  Sharp CLI not in PATH (this is normal)"
fi

# Check if uvicorn is available
if ! $PYTHON_CMD -m uvicorn --help &> /dev/null; then
    echo "⚠️  Uvicorn not found - installing..."
    pip install uvicorn fastapi python-multipart
else
    echo "✅ Uvicorn found"
fi

# Check if backend.main module exists
if ! $PYTHON_CMD -c "import backend.main" 2>/dev/null; then
    echo "❌ Cannot import backend.main"
    echo "Make sure you're in the project root and dependencies are installed."
    exit 1
else
    echo "✅ Backend module ready"
fi

echo "=============================================="
echo "🚀 Starting backend server on http://0.0.0.0:8000"
echo "Press Ctrl+C to stop"
echo "=============================================="

# Run the FastAPI server
$PYTHON_CMD -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --limit-max-requests 1000 --timeout-keep-alive 300
