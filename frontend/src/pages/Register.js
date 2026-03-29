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
  const navigate = useNavigate();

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
      alert("User Registered Successfully");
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
                     "Registration Failed";
      alert(message);
    }
  };

  return (
    <div className="auth-page" style={{ backgroundImage: "url('/background.jpg')" }}>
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
            <label className="form-label">I am a</label>
            <select className="input-control" name="role" value={user.role} onChange={handleChange}>
              <option value="freelancer">Freelancer (looking for work)</option>
              <option value="client">Client (hiring talent)</option>
            </select>
          </div>
          <button className="btn btn-primary btn-block mb-md" type="submit">Create account</button>
        </form>
        <p className="text-muted">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
