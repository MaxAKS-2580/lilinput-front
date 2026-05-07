import { useState, useRef } from "react";
import axios from "axios";
import logo from "./assets/logo.png";

const FILE_TYPES = {
  // Images
  "image/jpeg": { label: "JPEG Image", icon: "🖼", method: "Sharp / MozJPEG", color: "#f59e0b" },
  "image/png":  { label: "PNG Image",  icon: "🖼", method: "Sharp / OptiPNG", color: "#f59e0b" },
  "image/webp": { label: "WebP Image", icon: "🖼", method: "Sharp / WebP",    color: "#f59e0b" },
  "image/gif":  { label: "GIF Image",  icon: "🖼", method: "Gifsicle",        color: "#f59e0b" },

  // Documents
  "application/pdf": { label: "PDF Document", icon: "📄", method: "Ghostscript / PDF compress", color: "#ef4444" },

  // Archives (re-compress)
  "application/zip":  { label: "ZIP Archive",  icon: "📦", method: "Deflate / Re-pack",    color: "#3b82f6" },
  "application/gzip": { label: "GZIP Archive", icon: "📦", method: "GZIP Max",             color: "#3b82f6" },
  "application/x-tar":{ label: "TAR Archive",  icon: "📦", method: "TAR + Brotli",         color: "#3b82f6" },

  // Text / Code
  "text/plain":       { label: "Text File",  icon: "📝", method: "GZIP / Brotli",   color: "#10b981" },
  "text/html":        { label: "HTML File",  icon: "📝", method: "Minify + Brotli", color: "#10b981" },
  "text/css":         { label: "CSS File",   icon: "📝", method: "Minify + Brotli", color: "#10b981" },
  "application/json": { label: "JSON File",  icon: "📝", method: "Minify + GZIP",   color: "#10b981" },
  "application/javascript": { label: "JS File", icon: "📝", method: "Minify + GZIP", color: "#10b981" },

  // Video
  "video/mp4":  { label: "MP4 Video", icon: "🎬", method: "FFmpeg H.265/HEVC", color: "#8b5cf6" },
  "video/webm": { label: "WebM Video",icon: "🎬", method: "FFmpeg VP9",        color: "#8b5cf6" },

  // Audio
  "audio/mpeg": { label: "MP3 Audio", icon: "🎵", method: "FFmpeg re-encode",  color: "#ec4899" },
  "audio/wav":  { label: "WAV Audio", icon: "🎵", method: "Convert to FLAC",   color: "#ec4899" },
};

const DEFAULT_TYPE = { label: "File", icon: "📁", method: "GZIP / Brotli", color: "#6b7280" };

export default function App() {
  const [file, setFile]         = useState(null);
  const [loading, setLoading]   = useState(false);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult]     = useState(null); // { originalSize, compressedSize, filename }
  const inputRef = useRef(null);

  const fileType = file ? (FILE_TYPES[file.type] || DEFAULT_TYPE) : null;

  const handleUpload = async () => {
    if (!file) return alert("Select a file first");
    const formData = new FormData();
    formData.append("file", file);
    setLoading(true);
    setProgress(0);
    setResult(null);
    try {
      const res = await axios.post("http://localhost:5000/upload", formData, {
        onUploadProgress: (e) => {
          setProgress(Math.round((e.loaded * 100) / e.total));
        },
      });
      setResult({
        originalSize:   res.data.originalSize,
        compressedSize: res.data.compressedSize,
        filename:       res.data.file,
      });
    } catch {
      alert("Compression failed. Check server logs.");
    }
    setLoading(false);
  };

  const handleDownload = () => {
    if (!result) return;
    window.location.href = `http://localhost:5000/download/${result.filename}`;
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) { setFile(dropped); setResult(null); }
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
    setResult(null);
  };

  const formatSize = (bytes) => {
    if (!bytes && bytes !== 0) return "";
    if (bytes < 1024)           return `${bytes} B`;
    if (bytes < 1024 * 1024)   return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const savings = result
    ? Math.round(((result.originalSize - result.compressedSize) / result.originalSize) * 100)
    : 0;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Bebas+Neue&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        body { background: #0a0a0a; min-height: 100vh; }

        .root {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: #0a0a0a;
          font-family: 'IBM Plex Mono', monospace;
          color: #e8e8e8;
          padding: 2rem;
          position: relative;
          overflow: hidden;
        }

        .root::before {
          content: '';
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px);
          background-size: 48px 48px;
          pointer-events: none;
        }

        .root::after {
          content: '';
          position: absolute;
          top: 0; left: 0;
          width: 200px; height: 200px;
          background: radial-gradient(circle at top left, rgba(139,92,246,0.12), transparent 70%);
          pointer-events: none;
        }

        .card {
          position: relative;
          width: 100%;
          max-width: 500px;
          background: #111;
          border: 1px solid #222;
          padding: 2.5rem;
        }

        .card::before, .card::after {
          content: '';
          position: absolute;
          width: 16px; height: 16px;
          border-color: #7c3aed;
          border-style: solid;
        }
        .card::before { top: -1px; left: -1px; border-width: 2px 0 0 2px; }
        .card::after  { bottom: -1px; right: -1px; border-width: 0 2px 2px 0; }

        .logo-wrap {
          display: flex;
          align-items: center;
          gap: 1rem;
          margin-bottom: 2rem;
          padding-bottom: 1.5rem;
          border-bottom: 1px solid #1e1e1e;
        }

        .logo-wrap img {
          height: 120px;
          width: auto;
          object-fit: contain;
          filter: brightness(1.1);
        }

        .tag {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 0.65rem;
          letter-spacing: 0.2em;
          color: #7c3aed;
          background: rgba(124,58,237,0.1);
          border: 1px solid rgba(124,58,237,0.25);
          padding: 2px 8px;
          margin-left: auto;
        }

        /* ── Supported types strip ── */
        .types-strip {
          display: flex;
          flex-wrap: wrap;
          gap: 0.4rem;
          margin-bottom: 1.25rem;
        }
        .type-pill {
          font-size: 0.58rem;
          letter-spacing: 0.06em;
          padding: 2px 7px;
          border-radius: 2px;
          border: 1px solid;
          opacity: 0.7;
        }

        /* ── Drop zone ── */
        .drop-zone {
          border: 1px dashed #2a2a2a;
          padding: 2rem 1.5rem;
          text-align: center;
          cursor: pointer;
          transition: border-color 0.2s, background 0.2s;
          position: relative;
          margin-bottom: 1.25rem;
        }
        .drop-zone:hover,
        .drop-zone.drag-over {
          border-color: #7c3aed;
          background: rgba(124,58,237,0.04);
        }
        .drop-zone input {
          position: absolute;
          inset: 0;
          opacity: 0;
          cursor: pointer;
          width: 100%;
          height: 100%;
        }
        .drop-icon { font-size: 2rem; margin-bottom: 0.75rem; display: block; opacity: 0.4; }
        .drop-label { font-size: 0.75rem; color: #555; letter-spacing: 0.05em; line-height: 1.6; }
        .drop-label strong { color: #aaa; font-weight: 500; }

        /* ── File info row ── */
        .file-info {
          background: #161616;
          border: 1px solid #222;
          padding: 0.75rem 1rem;
          margin-bottom: 1.25rem;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          animation: fadeSlide 0.25s ease;
        }
        @keyframes fadeSlide {
          from { opacity: 0; transform: translateY(-4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .file-icon { font-size: 1rem; flex-shrink: 0; }
        .file-name { font-size: 0.72rem; color: #ccc; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .file-meta { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; flex-shrink: 0; }
        .file-size { font-size: 0.68rem; color: #444; }
        .file-method { font-size: 0.58rem; letter-spacing: 0.05em; }

        /* ── Progress bar ── */
        .progress-wrap {
          margin-bottom: 1.25rem;
          animation: fadeSlide 0.2s ease;
        }
        .progress-label {
          display: flex;
          justify-content: space-between;
          font-size: 0.6rem;
          color: #444;
          margin-bottom: 0.4rem;
          letter-spacing: 0.06em;
        }
        .progress-bar {
          height: 3px;
          background: #1e1e1e;
          overflow: hidden;
        }
        .progress-fill {
          height: 100%;
          background: #7c3aed;
          transition: width 0.3s ease;
        }

        /* ── Result block ── */
        .result-block {
          background: #0d0d0d;
          border: 1px solid #1e1e1e;
          padding: 1rem;
          margin-bottom: 1.25rem;
          animation: fadeSlide 0.3s ease;
        }
        .result-row {
          display: flex;
          justify-content: space-between;
          font-size: 0.68rem;
          color: #555;
          margin-bottom: 0.35rem;
          letter-spacing: 0.04em;
        }
        .result-row span:last-child { color: #ccc; }
        .result-savings {
          margin-top: 0.5rem;
          padding-top: 0.5rem;
          border-top: 1px solid #1e1e1e;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.7rem;
        }
        .savings-pct {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 1.4rem;
          letter-spacing: 0.05em;
          color: #7c3aed;
        }

        /* ── Buttons ── */
        .btn {
          width: 100%;
          border: none;
          padding: 0.875rem 1.5rem;
          font-family: 'IBM Plex Mono', monospace;
          font-size: 0.75rem;
          font-weight: 600;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          cursor: pointer;
          position: relative;
          overflow: hidden;
          transition: background 0.2s, opacity 0.2s;
        }
        .btn-primary { background: #7c3aed; color: #fff; margin-bottom: 0.6rem; }
        .btn-primary:hover:not(:disabled) { background: #6d28d9; }
        .btn-primary:disabled { cursor: not-allowed; opacity: 0.7; }
        .btn-secondary { background: transparent; color: #7c3aed; border: 1px solid #7c3aed; }
        .btn-secondary:hover { background: rgba(124,58,237,0.08); }

        .btn.loading::after {
          content: '';
          position: absolute;
          top: 0; left: -100%;
          width: 100%; height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent);
          animation: shimmer 1.2s infinite;
        }
        @keyframes shimmer { to { left: 100%; } }

        .footer-row {
          display: flex;
          justify-content: space-between;
          margin-top: 1.5rem;
          font-size: 0.6rem;
          color: #2a2a2a;
          letter-spacing: 0.08em;
        }
      `}</style>

      <div className="root">
        <div className="card">

          {/* Header */}
          <div className="logo-wrap">
            <img src={logo} alt="Lilinput Logo" />
            <span className="tag">FILE COMPRESSOR</span>
          </div>

          {/* Supported type pills */}
          <div className="types-strip">
            {[
              { label: "PDF",   color: "#ef4444" },
              { label: "IMG",   color: "#f59e0b" },
              { label: "VIDEO", color: "#8b5cf6" },
              { label: "AUDIO", color: "#ec4899" },
              { label: "TEXT",  color: "#10b981" },
              { label: "ZIP",   color: "#3b82f6" },
              { label: "JSON",  color: "#10b981" },
              { label: "HTML",  color: "#10b981" },
            ].map(({ label, color }) => (
              <span
                key={label}
                className="type-pill"
                style={{ color, borderColor: color, background: `${color}12` }}
              >
                {label}
              </span>
            ))}
          </div>

          {/* Drop zone */}
          <div
            className={`drop-zone${dragging ? " drag-over" : ""}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/*,application/pdf,application/zip,application/gzip,application/x-tar,text/*,application/json,application/javascript,video/mp4,video/webm,audio/mpeg,audio/wav"
              onChange={handleFileChange}
              onClick={(e) => e.stopPropagation()}
            />
            <span className="drop-icon">⬆</span>
            <p className="drop-label">
              <strong>Click to select</strong> or drag &amp; drop<br />
              PDF · Images · Video · Audio · Text · Archives
            </p>
          </div>

          {/* File info */}
          {file && (
            <div className="file-info">
              <span className="file-icon">{fileType?.icon}</span>
              <span className="file-name">{file.name}</span>
              <div className="file-meta">
                <span className="file-size">{formatSize(file.size)}</span>
                <span className="file-method" style={{ color: fileType?.color }}>
                  {fileType?.method}
                </span>
              </div>
            </div>
          )}

          {/* Upload progress */}
          {loading && (
            <div className="progress-wrap">
              <div className="progress-label">
                <span>UPLOADING</span>
                <span>{progress}%</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {/* Result */}
          {result && (
            <div className="result-block">
              <div className="result-row">
                <span>ORIGINAL SIZE</span>
                <span>{formatSize(result.originalSize)}</span>
              </div>
              <div className="result-row">
                <span>COMPRESSED SIZE</span>
                <span>{formatSize(result.compressedSize)}</span>
              </div>
              <div className="result-savings">
                <span style={{ color: "#555", fontSize: "0.68rem", letterSpacing: "0.05em" }}>
                  SPACE SAVED
                </span>
                <span className="savings-pct">{savings}% ↓</span>
              </div>
            </div>
          )}

          {/* Compress button */}
          <button
            className={`btn btn-primary${loading ? " loading" : ""}`}
            onClick={handleUpload}
            disabled={loading || !file}
          >
            {loading ? "Compressing..." : "Compress File"}
          </button>

          {/* Download button */}
          {result && (
            <button className="btn btn-secondary" onClick={handleDownload}>
              ↓ Download Compressed File
            </button>
          )}

          <div className="footer-row">
            <span>LILINPUT · v2.0</span>
            <span>MULTI-FORMAT COMPRESSION</span>
          </div>
        </div>
      </div>
    </>
  );
}