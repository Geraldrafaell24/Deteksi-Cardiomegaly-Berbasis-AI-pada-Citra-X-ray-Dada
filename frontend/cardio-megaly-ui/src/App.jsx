import { useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  BrainCircuit,
  CheckCircle2,
  ChevronRight,
  FileImage,
  HeartPulse,
  ImagePlus,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UploadCloud,
  X,
} from "lucide-react";
import "./App.css";

const API_URL = "http://localhost:8000/predict";
const MAX_FILE_SIZE = 8 * 1024 * 1024;

const stats = [
  { value: "3 Langkah", label: "Alur analisis sederhana" },
  { value: "< 10 dtk", label: "Simulasi proses AI cepat" },
  { value: "Privasi", label: "Desain berfokus keamanan data" },
];

const steps = [
  {
    icon: UploadCloud,
    title: "Upload X-ray",
    text: "Tarik gambar X-ray dada ke area upload atau pilih file dari perangkat.",
  },
  {
    icon: BrainCircuit,
    title: "AI menganalisis",
    text: "Sistem membaca pola visual dan menyiapkan ringkasan prediksi yang mudah dipahami.",
  },
  {
    icon: Stethoscope,
    title: "Tinjau hasil",
    text: "Lihat prediksi, confidence, dan rekomendasi tindak lanjut secara jelas.",
  },
];

const benefits = [
  {
    icon: HeartPulse,
    title: "Fokus kardiologi",
    text: "Interface dibuat khusus untuk skrining awal kondisi jantung dari X-ray dada.",
  },
  {
    icon: Sparkles,
    title: "Premium & mudah dipakai",
    text: "Tampilan bersih, modern, dan nyaman untuk pasien, dokter, maupun tenaga medis.",
  },
  {
    icon: Activity,
    title: "Feedback real-time",
    text: "Preview, validasi file, loading state, dan hasil analisis ditampilkan secara responsif.",
  },
];

const security = [
  "Validasi jenis file gambar sebelum analisis",
  "Batas ukuran file untuk menjaga performa aplikasi",
  "Desain siap dikembangkan dengan enkripsi dan audit akses",
];

function App() {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [file, setFile] = useState(null);

  const hasImage = Boolean(preview);

  const resultAccent = useMemo(() => {
    if (!result) return "";
    return result.tone === "success"
      ? "result-success"
      : result.tone === "warning"
      ? "result-warning"
      : "result-info";
  }, [result]);

  function handleFile(selectedFile) {
    setError("");
    setResult(null);

    if (!selectedFile) return;

    if (!selectedFile.type.startsWith("image/")) {
      setPreview(null);
      setFileName("");
      setFile(null);
      setError("File harus berupa gambar X-ray, misalnya JPG, PNG, atau WEBP.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setPreview(null);
      setFileName("");
      setFile(null);
      setError("Ukuran file terlalu besar. Maksimal 8 MB.");
      return;
    }

    setFile(selectedFile);

    const reader = new FileReader();
    reader.onload = () => {
      setPreview(reader.result);
      setFileName(selectedFile.name);
    };
    reader.readAsDataURL(selectedFile);
  }

  function onDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    handleFile(event.dataTransfer.files?.[0]);
  }

  async function analyzeImage() {
    if (!file || isLoading) return;

    setIsLoading(true);
    setProgress(0);
    setError("");
    setResult(null);

    let interval;

    try {
      const formData = new FormData();
      formData.append("file", file);

      let progressValue = 0;
      interval = setInterval(() => {
        progressValue += Math.random() * 10;
        if (progressValue >= 90) progressValue = 90;
        setProgress(Math.floor(progressValue));
      }, 200);

      const response = await fetch(API_URL, {
        method: "POST",
        body: formData,
      });

      clearInterval(interval);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Terjadi kesalahan saat memproses gambar.");
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      const prediction = data.prediction || data.result || "Perlu pemeriksaan lanjutan";
      const normalizedPrediction = prediction.toLowerCase();

      setProgress(100);

      setTimeout(() => {
        setResult({
          label:
            prediction === "Cardiomegaly"
              ? "Indikasi pembesaran jantung"
              : prediction,
          confidence: Math.round(Number(data.confidence || 0) * 100),
          description:
            data.description ||
            (normalizedPrediction.includes("cardiomegaly")
              ? "AI mendeteksi indikasi pembesaran jantung pada citra X-ray."
              : "AI tidak mendeteksi indikasi pembesaran jantung yang kuat."),
          recommendation:
            data.recommendation ||
            (normalizedPrediction.includes("cardiomegaly")
              ? "Disarankan melakukan pemeriksaan lanjutan dengan dokter atau radiolog."
              : "Tetap konsultasikan ke dokter bila ada keluhan klinis."),
          tone:
            normalizedPrediction.includes("normal")
              ? "success"
              : normalizedPrediction.includes("cardiomegaly") ||
                normalizedPrediction.includes("pembesaran")
              ? "warning"
              : "info",
          gradcam: data.gradcam
        });

        setIsLoading(false);
      }, 500);
    } catch (error) {
      if (interval) clearInterval(interval);
      console.error(error);
      setError(error.message || "Gagal memproses gambar.");
      setIsLoading(false);
    }
  }

  function resetUpload() {
    setPreview(null);
    setFileName("");
    setResult(null);
    setError("");
    setFile(null);
    setProgress(0);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <main className="app-shell">
      <nav className="navbar">
        <a className="brand" href="#home" aria-label="CardioVision AI">
          <span className="brand-icon">
            <HeartPulse size={24} />
          </span>
          <span>
            <strong>CardioVision</strong>
            <small>AI Health Screening</small>
          </span>
        </a>

        <div className="nav-links">
          <a href="#cara-kerja">Cara Kerja</a>
          <a href="#keunggulan">Keunggulan</a>
          <a href="#keamanan">Keamanan</a>
        </div>

        <a className="nav-cta" href="#analisis">
          Mulai Analisis
          <ChevronRight size={17} />
        </a>
      </nav>

      <section id="home" className="hero-section">
        <div className="hero-content">
          <span className="eyebrow">
            <ShieldCheck size={16} />
            Platform AI untuk skrining X-ray dada
          </span>
          <h1>Prediksi kondisi jantung dari X-ray dada dengan pengalaman premium.</h1>
          <p>
            Upload citra X-ray, jalankan analisis AI, lalu tinjau hasil prediksi
            beserta tingkat confidence dalam tampilan yang jelas dan profesional.
          </p>

          <div className="hero-actions">
            <a className="primary-button" href="#analisis">
              Coba Analisis Sekarang
              <Sparkles size={18} />
            </a>
            <a className="secondary-button" href="#cara-kerja">
              Lihat Cara Kerja
            </a>
          </div>

          <div className="stats-grid">
            {stats.map((item) => (
              <div className="stat-card" key={item.label}>
                <strong>{item.value}</strong>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="hero-visual">
          <div className="glass-card monitor-card">
            <div className="scan-header">
              <span>
                <Activity size={18} />
                AI Chest Scan
              </span>
              <small>Live Preview</small>
            </div>
            <div className="scan-window">
              <div className="scan-heart">
                <HeartPulse size={70} />
              </div>
              <span className="scan-line" />
            </div>
            <div className="mini-result">
              <span>Confidence</span>
              <strong>92%</strong>
            </div>
          </div>
        </div>
      </section>

      <section id="analisis" className="analysis-section">
        <div className="section-heading">
          <span className="eyebrow">
            <BrainCircuit size={16} />
            AI Prediction Workflow
          </span>
          <h2>Upload X-ray dan lihat hasil prediksi</h2>
          <p>Alur dibuat sederhana: upload, klik analisis, tunggu proses AI, lalu tinjau hasil.</p>
        </div>

        <div className="analysis-grid">
          <div className="upload-panel glass-card">
            <div
              className={`dropzone ${isDragging ? "dragging" : ""} ${hasImage ? "has-image" : ""}`}
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={onDrop}
              onClick={() => inputRef.current?.click()}
              role="button"
              tabIndex="0"
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  inputRef.current?.click();
                }
              }}
            >
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                onChange={(event) => handleFile(event.target.files?.[0])}
                hidden
              />

              {hasImage ? (
                <div className="preview-wrap">
                  <img src={preview} alt="Preview X-ray yang diunggah" />

                  {isLoading && (
                    <div className="scan-overlay">
                      <div className="scan-laser" />

                      <div className="scan-info">
                        <span>Scanning...</span>
                        <strong>AI sedang menganalisis gambar</strong>

                        <div className="scan-progress">
                          <div style={{ width: `${progress}%` }} />
                        </div>

                        <small>{progress}%</small>
                      </div>
                    </div>
                  )}

                  <button
                    className="remove-button"
                    onClick={(event) => {
                      event.stopPropagation();
                      resetUpload();
                    }}
                    aria-label="Hapus gambar"
                  >
                    <X size={18} />
                  </button>
                </div>
              ) : (
                <div className="empty-state">
                  <span className="upload-icon">
                    <ImagePlus size={42} />
                  </span>
                  <h3>Upload gambar X-ray dada</h3>
                  <p>Drag & drop gambar di sini, atau klik untuk memilih file.</p>
                  <small>Format JPG, PNG, WEBP · Maksimal 8 MB</small>
                </div>
              )}
            </div>

            {fileName && (
              <div className="file-chip">
                <FileImage size={18} />
                <span>{fileName}</span>
              </div>
            )}

            {error && (
              <div className="error-message">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            <button
              className="analyze-button"
              disabled={!hasImage || isLoading}
              onClick={analyzeImage}
            >
              {isLoading ? (
                <>
                  <span className="spinner" />
                  Menganalisis...
                </>
              ) : (
                <>
                  Analisis Sekarang
                  <BrainCircuit size={19} />
                </>
              )}
            </button>
          </div>

          <aside className={`result-panel glass-card ${resultAccent}`}>
            {!result && !isLoading && (
              <div className="result-empty">
                <span>
                  <Stethoscope size={42} />
                </span>
                <h3>Hasil prediksi akan muncul di sini</h3>
                <p>
                  Setelah gambar diunggah dan dianalisis, sistem akan menampilkan
                  label prediksi, confidence, dan rekomendasi.
                </p>
              </div>
            )}

            {isLoading && (
              <div className="result-loading">
                <span className="large-spinner" />
                <h3>AI sedang memproses gambar</h3>
                <p>Mendeteksi pola visual pada X-ray dada...</p>
              </div>
            )}

            {result && (
              <div className="result-content">
                <div className="result-topline">
                  <span className="result-badge">
                    <CheckCircle2 size={18} />
                    Prediksi AI
                  </span>
                  <strong>{result.confidence}%</strong>
                </div>

                <h3>{result.label}</h3>
                <p>{result.description}</p>

                <div className="confidence-bar" aria-label={`Confidence ${result.confidence}%`}>
                  <span style={{ width: `${result.confidence}%` }} />
                </div>

                <div className="recommendation">
                  <strong>Rekomendasi</strong>
                  <p>{result.recommendation}</p>
                </div>
                  {result.gradcam && (
                    <div className="gradcam-preview">
                      <strong>AI Heatmap Area Perhatian</strong>
                      <p>
                        Area berwarna menunjukkan bagian yang paling diperhatikan model AI.
                      </p>
                      <img src={result.gradcam} alt="Grad-CAM Heatmap" />
                    </div>
                  )}
              </div>
            )}
            
            <div className="medical-disclaimer">
              <AlertCircle size={18} />
              <p>
                Disclaimer: hasil AI ini hanya untuk bantuan skrining awal dan
                bukan pengganti diagnosis, konsultasi, atau keputusan medis dari dokter.
              </p>
            </div>
          </aside>
        </div>
      </section>

      <section id="cara-kerja" className="info-section">
        <div className="section-heading">
          <span className="eyebrow">Cara Kerja</span>
          <h2>Dibuat agar proses klinis terasa lebih sederhana</h2>
        </div>
        <div className="cards-grid">
          {steps.map(({ icon: Icon, title, text }) => (
            <article className="feature-card" key={title}>
              <span>
                <Icon size={25} />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="keunggulan" className="info-section">
        <div className="section-heading">
          <span className="eyebrow">Keunggulan</span>
          <h2>Interface profesional untuk pasien dan tenaga medis</h2>
        </div>
        <div className="cards-grid">
          {benefits.map(({ icon: Icon, title, text }) => (
            <article className="feature-card" key={title}>
              <span>
                <Icon size={25} />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="keamanan" className="security-section glass-card">
        <div>
          <span className="eyebrow">
            <LockKeyhole size={16} />
            Keamanan Data
          </span>
          <h2>Dirancang dengan prinsip privasi sejak awal</h2>
          <p>
            Frontend ini siap dihubungkan ke backend AI yang menerapkan enkripsi,
            kontrol akses, dan audit untuk lingkungan health-tech.
          </p>
        </div>
        <ul>
          {security.map((item) => (
            <li key={item}>
              <ShieldCheck size={19} />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <footer className="footer">
        <strong>CardioVision AI</strong>
        <span>© 2026 · AI-assisted X-ray screening interface</span>
      </footer>
    </main>
  );
}

export default App;
