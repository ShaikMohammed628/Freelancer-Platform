import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

function Register() {
  const [user, setUser] = useState({
    name: "",
    email: "",
    password: "",
    role: "freelancer"
  });
  const [showSuccess, setShowSuccess] = useState(false);
  const [theme, setTheme] = useState(document.documentElement.getAttribute('data-theme') || 'dark');
  const navigate = useNavigate();

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("theme", newTheme);
    setTheme(newTheme);
  };

  const handleChange = (e) => {
    setUser({
      ...user,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const res = await axios.post("http://localhost:5000/api/auth/register", user);
      
      // Show success notification
      setShowSuccess(true);
      
      // Delay redirect to show the nice popup
      setTimeout(() => {
        const userRole = res.data.data.role;
        if (userRole === "client") {
          navigate("/client-dashboard");
        } else {
          navigate("/freelancer-dashboard");
        }
      }, 2000);

    } catch (error) {
      console.error(error);
      const message = error.response?.data?.message || 
                     (error.response?.data?.errors && error.response.data.errors[0]?.msg) ||
                     "Registration Failed";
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

      {/* Success Notification */}
      <div className={`success-toast ${showSuccess ? 'show' : ''}`}>
        <div className="success-toast-icon">✓</div>
        <div className="success-toast-content">
          <div className="success-toast-title">Success!</div>
          <div className="success-toast-message">Your account has been created. Redirecting...</div>
        </div>
      </div>

      <div className="auth-card">
        <h2 className="mb-lg" style={{ fontSize: 'var(--font-size-xxl)' }}>Freelancer</h2>
        <h3 className="mb-md">Create an account</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Name</label>
            <input
              className="input-control"
              type="text"
              name="name"
              placeholder="Enter full name"
              value={user.name}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              className="input-control"
              type="email"
              name="email"
              placeholder="Enter your email"
              value={user.email}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              className="input-control"
              type="password"
              name="password"
              placeholder="Create a password"
              value={user.password}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Choose Role</label>
            <select className="input-control" name="role" value={user.role} onChange={handleChange}>
              <option value="freelancer">Freelancer</option>
              <option value="client">Client</option>
            </select>
          </div>
          <button className="btn btn-primary btn-block mb-md" type="submit" disabled={showSuccess}>
            {showSuccess ? 'Creating...' : 'Create account'}
          </button>
        </form>
        <p className="text-muted">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
