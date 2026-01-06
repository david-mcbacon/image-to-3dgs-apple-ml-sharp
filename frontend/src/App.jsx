import { useState } from "react";
import "./App.css";

// Use relative URL to go through nginx proxy, or absolute for development
const API_URL = import.meta.env.VITE_API_URL || "/api";

function App() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError(null);
      setSuccess(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!file) {
      setError("Please select an image file");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch(`${API_URL}/predict`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ detail: "Unknown error" }));
        throw new Error(
          errorData.detail || `HTTP error! status: ${response.status}`
        );
      }

      // Get the filename from Content-Disposition header or use original filename
      const contentDisposition = response.headers.get("Content-Disposition");
      let filename = file.name.replace(/\.[^/.]+$/, ".ply");
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }

      // Download the file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      setSuccess(true);
      setFile(null);
      // Reset file input
      const fileInput = document.getElementById("file-input");
      if (fileInput) {
        fileInput.value = "";
      }
    } catch (err) {
      setError(err.message || "Failed to convert image");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <div className="container">
        <h1>Sharp 3DGS Converter</h1>
        <p className="subtitle">
          Convert images to 3D Gaussian Splatting (.ply) files
        </p>

        <form onSubmit={handleSubmit} className="upload-form">
          <div className="file-input-wrapper">
            <input
              id="file-input"
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/heic,image/webp"
              onChange={handleFileChange}
              disabled={loading}
              className="file-input"
            />
            <label htmlFor="file-input" className="file-label">
              {file ? file.name : "Choose an image file"}
            </label>
          </div>

          <button
            type="submit"
            disabled={!file || loading}
            className="convert-button"
          >
            {loading ? "Converting..." : "Convert to .ply"}
          </button>
        </form>

        {error && (
          <div className="message error">
            <strong>Error:</strong> {error}
          </div>
        )}

        {success && (
          <div className="message success">
            <strong>Success!</strong> Your .ply file has been downloaded.
          </div>
        )}

        <div className="info">
          <h2>Supported formats:</h2>
          <ul>
            <li>JPEG (.jpg, .jpeg)</li>
            <li>PNG (.png)</li>
            <li>HEIC (.heic)</li>
            <li>WebP (.webp)</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default App;
