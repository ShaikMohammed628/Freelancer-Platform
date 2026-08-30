import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

function Login() {
  const [form, setForm] = useState({ email: "", password: "", role: "freelancer" });
  const [showPassword, setShowPassword] = useState(false);
  const [theme, setTheme] = useState(document.documentElement.getAttribute('data-theme') || 'dark');
  const navigate = useNavigate();

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("theme", newTheme);
    setTheme(newTheme);
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const res = await axios.post("http://localhost:5000/api/auth/login", form);
      const userData = res.data.data;
      localStorage.setItem("user", JSON.stringify(userData));
      // Redirect based on role
      const userRole = res.data.data.role;
      if (userRole === "client") {
        navigate("/client-dashboard");
      } else {
        navigate("/freelancer-dashboard");
      }
    } catch (error) {
      console.error(error);
      const message = error.response?.data?.message || 
                     (error.response?.data?.errors && error.response.data.errors[0]?.msg) ||
                     "Login failed";
      alert(message);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg-anim" style={{ backgroundImage: "url('/background.jpg')" }}></div>
      <button 
        className="theme-switch-btn" 
        onClick={toggleTheme} 
        style={{ position: 'fixed', top: '1rem', right: '1rem', zIndex: 100 }}
        title="Toggle Theme"
      >
        {theme === 'light' ? '🌙' : '☀️'}
      </button>
      <div className="auth-card">
        <h2 className="mb-lg" style={{ fontSize: 'var(--font-size-xxl)' }}>Freelancer</h2>
        <h3 className="mb-md">Log in to your account</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              className="input-control"
              type="email"
              name="email"
              placeholder="Enter Email"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                className="input-control"
                style={{ width: '100%', paddingRight: '40px' }}
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter Password"
                value={form.password}
                onChange={handleChange}
                required
              />
              <span 
                className="password-toggle-icon"
                onClick={() => setShowPassword(!showPassword)}
                style={{ 
                  position: 'absolute', 
                  right: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)', 
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center'
                }}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M13.359 11.238C15.06 9.72 16 8 16 8s-3-5.5-8-5.5a7.028 7.028 0 0 0-2.79.588l.77.771A5.944 5.944 0 0 1 8 3.5c2.12 0 3.879 1.168 5.168 2.457A13.134 13.134 0 0 1 14.828 8c-.058.087-.122.183-.195.288-.335.48-.83 1.12-1.465 1.755l-.809-.805zm-4.14 4.14L8.5 14.661V14.5a.5.5 0 0 1-1 0v-.161L6.781 15.38A6.974 6.974 0 0 1 8 15.5c4 0 8-5.5 8-5.5s-.839-1.536-2.316-2.915l-1.396 1.396c.646.688 1.14 1.39 1.455 1.838.073.105.137.201.195.288a13.133 13.133 0 0 1-1.66 2.043 5.94 5.94 0 0 1-2.923 1.166l-.136.136zM8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zm3.905 6.025-1.55-1.55a3.5 3.5 0 0 1-4.81-4.81l-1.55-1.55A5.5 5.5 0 0 0 13.5 13.5zM2.641 2.641a.5.5 0 0 1 .708 0l11.01 11.01a.5.5 0 0 1-.708.708l-1.64-1.64c-1.12.72-2.475 1.28-4.011 1.28-4 0-8-5.5-8-5.5s1.25-2.296 3.42-3.832L1.933 3.35a.5.5 0 0 1 0-.708zM4.14 5.556a13.11 13.11 0 0 0-1.66 2.043c-.058.087-.122.183-.195.288.335.48.83 1.12 1.465 1.755C4.94 10.875 6.55 12 8 12c.7 0 1.36-.184 1.954-.509l-1.221-1.221a3.5 3.5 0 0 1-4.212-4.212L4.14 5.556z"/>
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M10.5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z"/>
                    <path d="M0 8s3-5.5 8-5.5S16 8 16 8s-3 5.5-8 5.5S0 8 0 8zm8 3.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/>
                  </svg>
                )}
              </span>
            </div>
            <div style={{ textAlign: "right", marginTop: "0.5rem" }}>
              <Link to="/forgot-password" style={{ fontSize: "0.9rem", color: "var(--color-primary)", textDecoration: "none" }}>Forgot Password?</Link>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Login As</label>
            <select
              className="input-control"
              name="role"
              value={form.role}
              onChange={handleChange}
              required
            >
              <option value="freelancer">Freelancer</option>
              <option value="client">Client</option>
            </select>
          </div>
          <button className="btn btn-primary btn-block mb-md" type="submit">Log In</button>
        </form>
        <p className="text-muted">
          Don't have an account? <Link to="/">Sign up</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
