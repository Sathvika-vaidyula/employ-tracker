
import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Auth.css";

const API_URL = import.meta.env.VITE_API_URL;
const FACE_API_URL =
  import.meta.env.VITE_FACE_API_URL || "http://127.0.0.1:8000";

function Login() {
  const [role, setRole] = useState("EMPLOYEE");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");

  const [step, setStep] = useState("login");
  const [method, setMethod] = useState("");
  const [loading, setLoading] = useState(false);
  const [faceStatus, setFaceStatus] = useState("idle");
  const [message, setMessage] = useState("");

  const [showCamera, setShowCamera] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const navigate = useNavigate();

  useEffect(() => {
    if (showCamera && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [showCamera]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setShowCamera(false);
    setCameraReady(false);
  };

  const finishLogin = (data) => {
    sessionStorage.setItem("authToken", data.token);
    sessionStorage.setItem("user", JSON.stringify(data.user));

    window.dispatchEvent(new Event("auth-changed"));

    navigate(role === "EMPLOYEE" ? "/tasks" : "/dashboard");
  };

  // Check email and password
  const handleLogin = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!email.trim() || !password) {
      setMessage("Please enter your email and password.");
      return;
    }

    setStep("method");
  };

  // FACE LOGIN: Open camera
  const startCamera = async () => {
    try {
      setMessage("");
      setFaceStatus("scanning");

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false
      });

      streamRef.current = stream;
      setShowCamera(true);
    } catch (error) {
      setFaceStatus("idle");
      setMessage("Unable to access camera. Please allow camera permission.");
    }
  };

  // FACE LOGIN: Capture and verify
  const handleFaceLogin = async () => {
    if (!videoRef.current || !cameraReady) {
      setMessage("Camera is not ready. Please try again.");
      return;
    }

    try {
      setFaceStatus("scanning");
      setLoading(true);
      setMessage("");

      const video = videoRef.current;
      const canvas = document.createElement("canvas");

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const context = canvas.getContext("2d");
      context.drawImage(video, 0, 0);

      const blob = await new Promise((resolve) => {
        canvas.toBlob(resolve, "image/jpeg", 0.9);
      });

      if (!blob) {
        throw new Error("Unable to capture image.");
      }

      const formData = new FormData();
      formData.append("file", blob, "face.jpg");

      // Generate face embedding
      const faceResponse = await fetch(
        `${FACE_API_URL}/face-embedding`,
        {
          method: "POST",
          body: formData
        }
      );

      const faceData = await faceResponse.json();

      if (!faceResponse.ok || !faceData.success) {
        throw new Error(
          faceData.detail || faceData.message || "Face capture failed."
        );
      }

      // Verify face and password
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
          role,
          verificationMethod: "FACE",
          faceEmbedding: faceData.embedding
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Face verification failed.");
      }

      if (!data.token || !data.user) {
        throw new Error("Login response is incomplete.");
      }

      stopCamera();
      setFaceStatus("success");
      setMessage("Face verified successfully!");

      // Show green success animation before navigation
      setTimeout(() => {
        finishLogin(data);
      }, 1200);

    } catch (error) {
      stopCamera();
      setFaceStatus("error");
      setMessage(error.message || "Face login failed.");
    } finally {
      setLoading(false);
    }
  };

  // OTP LOGIN: Verify password and request OTP
  const handleOTPLogin = async () => {
    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
          role,
          verificationMethod: "OTP"
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed.");
      }

      setPhone(data.phone);

      // Send OTP
      const otpResponse = await fetch(`${API_URL}/api/otp/send`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          phone: data.phone,
          email: email.trim(),
          role,
          purpose: "login"
        })
      });

      const otpData = await otpResponse.json();

      if (!otpResponse.ok) {
        throw new Error(otpData.message || "Unable to send OTP.");
      }

      setStep("otp");
      setMessage("OTP sent to your registered mobile number.");

    } catch (error) {
      setMessage(error.message || "Unable to continue with OTP.");
    } finally {
      setLoading(false);
    }
  };

  // OTP LOGIN: Verify OTP and create session
  const handleVerifyOTP = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(`${API_URL}/api/otp/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          phone,
          email: email.trim(),
          code: otp,
          purpose: "login",
          role
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "OTP verification failed.");
      }

      finishLogin(data);

    } catch (error) {
      setMessage(error.message || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const backToLogin = () => {
    stopCamera();
    setStep("login");
    setMethod("");
    setFaceStatus("idle");
    setMessage("");
    setOtp("");
  };

  return (
    <div className="auth-container">
      <div className="auth-card signup-animation">

        <div className="auth-icon">✦</div>

        <h1 className="taskflow-title">TaskFlow</h1>

        <p className="auth-subtitle">
          {step === "login" && "Welcome back! Please log in."}
          {step === "method" && "Choose your preferred login method."}
          {step === "face" && "Verify your identity with Face Login."}
          {step === "otp" && "Verify your mobile number to continue."}
        </p>

        {/* STEP 1: EMAIL AND PASSWORD */}
        {step === "login" && (
          <>
            <div className="role-selector">
              <button
                type="button"
                className={role === "EMPLOYEE" ? "active-role" : ""}
                onClick={() => setRole("EMPLOYEE")}
              >
                Employee
              </button>

              <button
                type="button"
                className={role === "MANAGER" ? "active-role" : ""}
                onClick={() => setRole("MANAGER")}
              >
                Manager
              </button>
            </div>

            <form onSubmit={handleLogin}>
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <p className="forgot-password-link">
                <Link to="/forgot-password">Forgot Password?</Link>
              </p>

              <button type="submit">Continue</button>
            </form>

            <p className="signup-link">
              Don't have an account?{" "}
              {role === "EMPLOYEE" ? (
                <Link to="/signup/employee">Employee Sign Up</Link>
              ) : (
                <Link to="/signup/manager">Manager Sign Up</Link>
              )}
            </p>
          </>
        )}

        {/* STEP 2: CHOOSE FACE OR OTP */}
        {step === "method" && (
          <div className="login-method-section">

            <button
              type="button"
              className="method-card"
              onClick={() => {
                setMethod("FACE");
                setStep("face");
                startCamera();
              }}
            >
              <span className="method-icon">◎</span>
              <span className="method-content">
                <strong>Face Login</strong>
                <small>Scan your face to log in</small>
              </span>
              <span className="method-arrow">›</span>
            </button>

            <button
              type="button"
              className="method-card"
              onClick={handleOTPLogin}
              disabled={loading}
            >
              <span className="method-icon">✉</span>
              <span className="method-content">
                <strong>{loading ? "Sending OTP..." : "OTP Login"}</strong>
                <small>Receive a code on your mobile</small>
              </span>
              <span className="method-arrow">›</span>
            </button>

            <button
              type="button"
              className="secondary-auth-button"
              onClick={backToLogin}
            >
              Back
            </button>
          </div>
        )}

        {/* STEP 3: FACE SCANNING */}
        {step === "face" && (
          <div className="face-login-section">

            <div className={`face-scan-container ${faceStatus}`}>
              {faceStatus === "success" ? (
                <div className="face-success-check">
                  ✓
                </div>
              ) : (
                <div className="face-scan-ring">
                  {showCamera ? (
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      onLoadedMetadata={() => setCameraReady(true)}
                    />
                  ) : (
                    <div className="face-placeholder">◎</div>
                  )}
                  <div className="face-scan-line"></div>
                </div>
              )}
            </div>

            <h3 className="face-status-title">
              {faceStatus === "success" && "Face Verified"}
              {faceStatus === "scanning" && "Scanning your face..."}
              {faceStatus === "error" && "Verification Failed"}
              {faceStatus === "idle" && "Position your face"}
            </h3>

            <p className="face-status-description">
              {faceStatus === "success"
                ? "Identity confirmed. Logging you in..."
                : faceStatus === "scanning"
                ? "Look directly at the camera and keep still."
                : faceStatus === "error"
                ? "Please try again with clear lighting."
                : "Place your face inside the circular frame."}
            </p>

            {faceStatus === "error" && (
              <button
                type="button"
                onClick={() => {
                  setFaceStatus("idle");
                  setMessage("");
                  startCamera();
                }}
              >
                Try Again
              </button>
            )}

            {faceStatus !== "success" && (
              <button
                type="button"
                onClick={handleFaceLogin}
                disabled={!cameraReady || loading || !showCamera}
              >
                {loading ? "Verifying..." : "Scan & Verify"}
              </button>
            )}

            <button
              type="button"
              className="secondary-auth-button"
              onClick={backToLogin}
              disabled={loading || faceStatus === "success"}
            >
              Back
            </button>
          </div>
        )}

        {/* STEP 4: OTP VERIFICATION */}
        {step === "otp" && (
          <form onSubmit={handleVerifyOTP}>
            <p className="otp-description">
              Enter the OTP sent to your registered mobile number.
            </p>

            <input
              type="text"
              placeholder="Enter OTP"
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? "Verifying..." : "Verify OTP"}
            </button>

            <button
              type="button"
              className="secondary-auth-button"
              onClick={backToLogin}
              disabled={loading}
            >
              Back to Login
            </button>
          </form>
        )}

        {message && (
          <p
            className={`auth-message ${
              faceStatus === "success" ? "success-message" : ""
            }`}
            role="alert"
          >
            {message}
          </p>
        )}

      </div>
    </div>
  );
}

export default Login;
