# Image to 3D Gaussian Splatting Converter

A simple web application that converts your photos into interactive 3D scenes using Apple's ML-Sharp model. Upload an image, and get a 3D Gaussian Splatting file (.ply) that you can view and use in 3D software.

## What You'll Need

### For macOS Users:

- **macOS** (any recent version)
- **Docker Desktop** - [Download here](https://www.docker.com/products/docker-desktop/)
- **Terminal** (comes with macOS)

### For Windows Users:

- **Windows 10 or 11**
- **Docker Desktop** - [Download here](https://www.docker.com/products/docker-desktop/)
- **Command Prompt** or **PowerShell** (comes with Windows)

### Important Notes:

- **First-time setup**: The application will download the ML-Sharp model (~2-3 GB) on first run. This is a one-time download and may take several minutes depending on your internet connection.
- **Internet connection**: Required for the initial model download. After that, you can use the app offline.
- **Storage space**: Make sure you have at least 5 GB of free disk space.

## Quick Start

### macOS Users

1. **Open Terminal**

   - Press `Cmd + Space`, type "Terminal", and press Enter

2. **Navigate to the project folder**

   ```bash
   cd /path/to/image-to-3dgs-ml-sharp
   ```

   _(Replace `/path/to/` with the actual location where you downloaded this project)_

3. **Make the script executable** (first time only)

   ```bash
   chmod +x run-app.sh
   chmod +x backend/run_native.sh
   ```

4. **Start the application**

   ```bash
   ./run-app.sh
   ```

5. **Wait for everything to start**

   - The script will automatically:
     - Check if Docker is running
     - Install Miniconda (if needed)
     - Set up Python environment
     - Download the model (first time only - this takes a few minutes)
     - Start the frontend and backend

6. **Open your web browser**

   - Go to: **http://localhost:3000**
   - You should see the upload interface

7. **To stop the application**
   - Press `Ctrl + C` in the Terminal window

### Windows Users

1. **Open Command Prompt or PowerShell**

   - Press `Windows + R`, type `cmd`, and press Enter
   - Or search for "PowerShell" in the Start menu

2. **Navigate to the project folder**

   ```cmd
   cd C:\path\to\image-to-3dgs-ml-sharp
   ```

   _(Replace `C:\path\to\` with the actual location where you downloaded this project)_

3. **Start the application**

   ```cmd
   docker compose up --build
   ```

4. **Wait for everything to start**

   - Docker will automatically:
     - Build the frontend and backend containers
     - Download the model (first time only - this takes a few minutes)
     - Start both services

5. **Open your web browser**

   - Go to: **http://localhost:3000**
   - You should see the upload interface

6. **To stop the application**
   - Press `Ctrl + C` in the Command Prompt window
   - Then run: `docker compose down`

## How to Use

1. **Upload an image**

   - Click "Choose and image file"
   - Supported formats: JPG, JPEG, PNG, HEIC, WEBP

2. **Convert to 3D**

   - Click "Convert to .ply"
   - Wait for processing (usually 5-10 seconds on macOS, 30-60 seconds on Windows), depending on your system resources
   - The .ply file will be downloaded to your computer and a 3D scene will appear automatically

3. **View and interact**

   - Use your mouse to rotate, zoom, and pan the 3D scene
   - Use W, A, S, D or arrow keys to move the camera
   - The scene is interactive - explore different angles!

## Troubleshooting

### "Docker is not running"

- **macOS**: Open Docker Desktop from Applications. Wait for it to fully start (whale icon in menu bar should be steady).
- **Windows**: Open Docker Desktop from Start menu. Wait for it to fully start (whale icon in system tray should be steady).

### "Port already in use" error

- Another application is using port 3000 or 8000
- **macOS**: Stop the app (`Ctrl + C`) and try again
- **Windows**: Run `docker compose down` first, then try again

### Model download is slow

- The model file is large (~2-3 GB). This is normal for the first run.
- Make sure you have a stable internet connection.
- The download happens automatically - just wait for it to complete.

### "Permission denied" error (macOS)

- Make sure you ran: `chmod +x run-app.sh` and `chmod +x backend/run_native.sh`
- Or try: `bash run-app.sh` instead

### Backend won't start (macOS)

- The script will automatically install Miniconda if needed
- If you see errors, make sure you have internet connection for the first setup
- Try running `./backend/run_native.sh` separately to see detailed error messages

### Frontend shows "Connection Error"

- **macOS**: Make sure both frontend (Docker) and backend (native) are running
- **Windows**: Make sure Docker containers are running (`docker compose ps`)
- Check that backend is accessible at http://localhost:8000/health

### Conversion takes too long

- **macOS**: Should be 5-10 seconds. If longer, check your system resources.
- **Windows**: Docker conversion takes 30-60 seconds. This is normal.
- Make sure you're not running too many other applications.

## What's Happening Behind the Scenes?

- **Frontend**: A web interface built with React that lets you upload images and view 3D results
- **Backend**: A Python server that uses Apple's ML-Sharp model to convert images to 3D Gaussian Splatting
- **Model**: Apple's open-source ML-Sharp neural network (downloaded automatically on first run)

## System Requirements

- **macOS**: 8 GB RAM minimum, 16 GB recommended
- **Windows**: 8 GB RAM minimum, 16 GB recommended
- **Disk Space**: 5 GB free space minimum
- **Internet**: Required for initial setup and model download

## Technical Details (For Developers)

- **Frontend**: React + Vite + Three.js + Spark.js
- **Backend**: FastAPI + PyTorch + ML-Sharp
- **Model**: ML-Sharp (Apple, open-source, non-commercial license)
- **Output Format**: PLY files (3D Gaussian Splatting)

## License

This project wraps Apple's ML-Sharp model. This repository contains code with different licenses:

- **Root LICENSE** - MIT License for the wrapper code (backend, frontend, Docker setup, scripts)
- **cli/LICENSE** - Apple's license for the ML-Sharp code (non-commercial use)
- **cli/LICENSE_MODEL** - Apple's license for the ML-Sharp model (research purposes only, non-commercial)

**Important**: While the wrapper code is open-source under MIT, the underlying Apple ML-Sharp code and model are restricted to non-commercial research purposes only. Please review all license files before using this software.

## Need Help?

If you encounter issues not covered here:

1. Check that Docker Desktop is running
2. Make sure you have enough disk space
3. Ensure your internet connection is stable (for first-time setup)
4. Try restarting Docker Desktop and running the setup again

## Credits

Built around Apple's ML-Sharp model. Original research paper: [Sharp Monocular View Synthesis in Less Than a Second](https://arxiv.org/abs/2512.10685)
