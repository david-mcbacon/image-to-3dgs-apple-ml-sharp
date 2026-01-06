import { useState, useEffect } from "react";
import "./App.css";
import SparkR3F from "./components/splat-viewer";

// Use relative URL to go through nginx proxy, or absolute for development
const API_URL = import.meta.env.VITE_API_URL || "/api";

function App() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [convertedFileUrl, setConvertedFileUrl] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError(null);
      setSuccess(false);

      // Create preview URL
      const previewUrl = URL.createObjectURL(selectedFile);
      setPreview(previewUrl);
    }
  };

  // Clean up preview URL when component unmounts or file changes
  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
      if (convertedFileUrl) {
        URL.revokeObjectURL(convertedFileUrl);
      }
    };
  }, [preview, convertedFileUrl]);

  const handleNewUpload = () => {
    // Reset state to go back to upload form
    if (convertedFileUrl) {
      URL.revokeObjectURL(convertedFileUrl);
    }
    setConvertedFileUrl(null);
    setFile(null);
    setPreview(null);
    setError(null);
    setSuccess(false);
    // Reset file input
    const fileInput = document.getElementById("file-input");
    if (fileInput) {
      fileInput.value = "";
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

      // Get the file blob
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      // Download the file
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      // Store the URL for the viewer (don't revoke it yet)
      setConvertedFileUrl(url);
      setSuccess(true);
      setFile(null);
      // Clean up preview
      if (preview) {
        URL.revokeObjectURL(preview);
        setPreview(null);
      }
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
      {!convertedFileUrl ? (
        <div className="container">
          <h1>Sharp 3DGS Converter</h1>
          <p className="subtitle">
            Convert images to 3D Gaussian Splatting (.ply) files with Apple's
            ML-SHARP model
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

            {preview && (
              <div className="image-preview-wrapper">
                <img src={preview} alt="Preview" className="image-preview" />
              </div>
            )}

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
              <strong>Success!</strong> Your .ply file has been downloaded.{" "}
              <a
                href="https://superspl.at/editor"
                target="_blank"
                rel="noopener noreferrer"
                className="supersplat-link"
              >
                Open in SuperSplat Editor
              </a>{" "}
              , drag and drop the .ply file into the editor to view your 3D
              scene.
            </div>
          )}

          <div className="info">
            <h2>Supported formats:</h2>
            <div className="format-badges">
              <span className="badge">.jpeg</span>
              <span className="badge">.jpg</span>
              <span className="badge">.png</span>
              <span className="badge">.heic</span>
              <span className="badge">.webp</span>
            </div>
          </div>

          <div className="attribution">
            Created by{" "}
            <a
              href="https://x.com/DavidMcBacon"
              target="_blank"
              rel="noopener noreferrer"
              className="attribution-link"
            >
              David McBacon
            </a>
          </div>
        </div>
      ) : (
        <>
          <SparkR3F fileUrl={convertedFileUrl} />
          <div className="viewer-controls">
            <button onClick={handleNewUpload} className="viewer-button">
              Upload New Image
            </button>
            <a
              href="https://superspl.at/editor"
              target="_blank"
              rel="noopener noreferrer"
              className="viewer-button viewer-button-link"
            >
              Open SuperSplat
            </a>
          </div>
        </>
      )}
    </div>
  );
}

export default App;
