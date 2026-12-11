
import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Auth.css";

const API_URL = import.meta.env.VITE_API_URL;
const FACE_API_URL =
  import.meta.env.VITE_FACE_API_URL || "http://127.0.0.1:8000";

function ManagerSignup() {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    inviteCode: ""
  });

  const [otpSent, setOtpSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [otp, setOtp] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [faceEmbedding, setFaceEmbedding] = useState(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOpen]);

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  // STEP 1: Validate details and send OTP
  const sendOTP = async () => {
    setMessage("");

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.password ||
      !form.confirmPassword ||
      !form.inviteCode.trim()
    ) {
      setMessage("Please fill in all fields.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    if (form.password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    const phone = form.phone.startsWith("+")
      ? form.phone
      : `+91${form.phone}`;

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/otp/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          purpose: "registration"
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to send OTP.");
      }

      setForm((prev) => ({
        ...prev,
        phone
      }));

      setOtpSent(true);
      setMessage("OTP sent successfully!");
    } catch (error) {
      setMessage(error.message || "Unable to send OTP.");
    } finally {
      setLoading(false);
    }
  };

  // STEP 2: Verify OTP
  const verifyOTP = async () => {
    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(`${API_URL}/api/otp/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: form.phone,
          code: otp,
          purpose: "registration"
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "OTP verification failed.");
      }

      setVerificationToken(data.verificationToken);
      setVerified(true);
      setMessage("Mobile number verified successfully!");
    } catch (error) {
      setMessage(error.message || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  // STEP 3: Open camera
  const startCamera = async () => {
    try {
      setMessage("");

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false
      });

      streamRef.current = stream;
      setCameraOpen(true);
      setFaceEmbedding(null);
      setMessage("Camera opened. Position your face clearly.");
    } catch (error) {
      setMessage("Unable to access camera. Please allow camera permission.");
    }
  };

  // STEP 4: Capture face and generate embedding
  const captureFace = async () => {
    try {
      if (!videoRef.current || videoRef.current.videoWidth === 0) {
        throw new Error("Camera is not ready. Please try again.");
      }

      setLoading(true);
      setMessage("");

      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;

      const context = canvas.getContext("2d");
      context.drawImage(videoRef.current, 0, 0);

      const blob = await new Promise((resolve) => {
        canvas.toBlob(resolve, "image/jpeg", 0.9);
      });

      if (!blob) {
        throw new Error("Unable to capture image.");
      }

      const imageFile = new File([blob], "face.jpg", {
        type: "image/jpeg"
      });

      const formData = new FormData();
      formData.append("file", imageFile);

      const response = await fetch(
        `${FACE_API_URL}/face-embedding`,
        {
          method: "POST",
          body: formData
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.detail || data.message || "Face capture failed.");
      }

      setFaceEmbedding(data.embedding);
      stopCamera();
      setCameraOpen(false);
      setMessage("Face enrollment completed successfully!");
    } catch (error) {
      setMessage(error.message || "Face capture failed.");
    } finally {
      setLoading(false);
    }
  };

  // STEP 5: Register manager
  const registerManager = async () => {
    try {
      setLoading(true);
      setMessage("");

      if (!faceEmbedding) {
        throw new Error("Please complete face enrollment first.");
      }

      const response = await fetch(
        `${API_URL}/api/auth/register/manager`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
            phone: form.phone,
            password: form.password,
            inviteCode: form.inviteCode,
            verificationToken,
            faceEmbedding
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Manager registration failed.");
      }

      setSuccess(true);
      setMessage("Manager account created! Redirecting to Login...");

      setTimeout(() => {
        navigate("/", {
          replace: true,
          state: {
            signupSuccess: true,
            message: "Manager account created successfully. Please log in."
          }
        });
      }, 1800);

    } catch (error) {
      setMessage(error.message || "Manager registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card signup-animation">
        <div className="auth-icon">✦</div>

        <h1>Manager Registration</h1>

        <p className="auth-subtitle">
          Create your TaskFlow Manager account
        </p>

        <form onSubmit={(e) => e.preventDefault()}>
          <input
            name="name"
            placeholder="Full Name"
            value={form.name}
            onChange={handleChange}
            disabled={otpSent || success}
            required
          />

          <input
            name="email"
            type="email"
            placeholder="Work Email"
            value={form.email}
            onChange={handleChange}
            disabled={otpSent || success}
            required
          />

          <input
            name="phone"
            placeholder="Mobile Number (e.g. +919876543210)"
            value={form.phone}
            onChange={handleChange}
            disabled={otpSent || success}
            required
          />

          <input
            name="password"
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            disabled={otpSent || success}
            required
          />

          <input
            name="confirmPassword"
            type="password"
            placeholder="Confirm Password"
            value={form.confirmPassword}
            onChange={handleChange}
            disabled={otpSent || success}
            required
          />

          <input
            name="inviteCode"
            type="password"
            placeholder="Manager Invitation Code"
            value={form.inviteCode}
            onChange={handleChange}
            disabled={otpSent || success}
            required
          />

          {!otpSent && (
            <button
              type="button"
              onClick={sendOTP}
              disabled={loading}
            >
              {loading ? "Sending..." : "Send OTP"}
            </button>
          )}

          {otpSent && !verified && (
            <div className="otp-section">
              <input
                placeholder="Enter OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                disabled={loading}
                required
              />

              <button
                type="button"
                onClick={verifyOTP}
                disabled={loading || !otp}
              >
                {loading ? "Verifying..." : "Verify OTP"}
              </button>
            </div>
          )}

          {verified && !success && (
            <div className="verified-section">
              <p className="verified-text">
                ✓ Mobile number verified
              </p>

              {!faceEmbedding && !cameraOpen && (
                <button
                  type="button"
                  onClick={startCamera}
                  disabled={loading}
                >
                  Open Camera for Face Enrollment
                </button>
              )}

              {cameraOpen && (
                <div>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{
                      width: "100%",
                      maxWidth: "350px",
                      borderRadius: "12px",
                      marginTop: "12px"
                    }}
                  />

                  <button
                    type="button"
                    onClick={captureFace}
                    disabled={loading}
                  >
                    {loading ? "Processing..." : "Capture Face"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      setCameraOpen(false);
                    }}
                    disabled={loading}
                  >
                    Cancel Camera
                  </button>
                </div>
              )}

              {faceEmbedding && (
                <p className="verified-text">
                  ✓ Face enrollment completed
                </p>
              )}

              <button
                type="button"
                onClick={registerManager}
                disabled={loading || !faceEmbedding}
              >
                {loading ? "Creating Account..." : "Create Manager Account"}
              </button>
            </div>
          )}

          {message && (
            <p className={`auth-message ${success ? "success-message" : ""}`}>
              {message}
            </p>
          )}
        </form>

        <p className="signup-link">
          Already have an account?{" "}
          <Link to="/">Login</Link>
        </p>
      </div>
    </div>
  );
}

export default ManagerSignup;
