import React, { useEffect, useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  
  const [profileForm, setProfileForm] = useState({
    name: "",
    dateOfBirth: "",
    phoneNumber: "",
    address: "",
    skills: "",
    experience: "Beginner",
    portfolioLink: "",
    resumeLink: "",
    shortBio: "",
    preferredCategory: "",
    availability: "Freelance",
    expectedRate: "",
  });

  const [loading, setLoading] = useState(true);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (!stored) {
      navigate("/login");
      return;
    }
    const parsed = JSON.parse(stored);
    if (!parsed.role) {
      navigate("/");
      return;
    }
    setUser(parsed);
    fetchProfile(parsed.token);
  }, [navigate]);

  const fetchProfile = async (token) => {
    try {
      const res = await axios.get("http://localhost:5000/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const dbUser = res.data.data;
      if (dbUser.freelancerProfile) {
        setProfileForm({
          name: dbUser.name || "",
          dateOfBirth: dbUser.dateOfBirth ? dbUser.dateOfBirth.split('T')[0] : "",
          phoneNumber: dbUser.phoneNumber || "",
          address: dbUser.address || "",
          skills: dbUser.freelancerProfile.skills ? dbUser.freelancerProfile.skills.join(", ") : "",
          experience: dbUser.freelancerProfile.experience || "Beginner",
          portfolioLink: dbUser.freelancerProfile.portfolioLink || "",
          resumeLink: dbUser.freelancerProfile.resumeLink || "",
          shortBio: dbUser.freelancerProfile.shortBio || "",
          preferredCategory: dbUser.freelancerProfile.preferredCategory || "",
          availability: dbUser.freelancerProfile.availability || "Freelance",
          expectedRate: dbUser.freelancerProfile.expectedRate || "",
        });
      } else {
        setProfileForm(prev => ({ 
          ...prev, 
          name: dbUser.name || "",
          dateOfBirth: dbUser.dateOfBirth ? dbUser.dateOfBirth.split('T')[0] : "",
          phoneNumber: dbUser.phoneNumber || "",
          address: dbUser.address || ""
        }));
      }
    } catch (err) {
      console.error(err);
      alert("Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setProfileForm({ ...profileForm, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const skillsArray = profileForm.skills
        ? profileForm.skills.split(",").map(s => s.trim())
        : [];
      
      const payload = { ...profileForm, skills: skillsArray };

      await axios.put("http://localhost:5000/api/auth/profile", payload, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      alert("Profile updated successfully!");
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to update profile");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    navigate("/login");
  };

  const getInitial = () => {
    return user?.name ? user.name.charAt(0).toUpperCase() : "?";
  };

  if (!user || loading) return <div className="text-center" style={{marginTop:"50px", color: "var(--color-text-muted)"}}>Loading...</div>;

  return (
    <div className="bg-body" style={{ minHeight: "100vh" }}>
      {/* Navbar */}
      <nav className="navbar">
        <div className="container navbar-container">
          <Link to={user.role === 'client' ? '/client-dashboard' : '/freelancer-dashboard'} className="navbar-brand">
            {user.role === 'client' ? 'Client Hub' : 'Freelancer Talent'}
          </Link>
          <div className="navbar-actions">
            <span className="navbar-username">{user.name}</span>
            <div className="avatar-wrapper" ref={dropdownRef}>
              <div
                className="avatar-circle"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                title={user.name}
              >
                {getInitial()}
              </div>
              <div className={`avatar-dropdown ${dropdownOpen ? "open" : ""}`}>
                <div className="avatar-dropdown-header">
                  <div className="dropdown-name">{user.name}</div>
                  <div className="dropdown-role">{user.role}</div>
                </div>
                <Link
                  to={user.role === 'client' ? '/client-dashboard' : '/freelancer-dashboard'}
                  className="avatar-dropdown-item"
                  onClick={() => setDropdownOpen(false)}
                >
                  📊 Dashboard
                </Link>
                <div className="avatar-dropdown-divider" />
                <button className="avatar-dropdown-item danger" onClick={handleLogout}>
                  🚪 Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main className="container" style={{ padding: "2rem 1.5rem", maxWidth: "800px" }}>
        {/* Breadcrumb */}
        <nav className="breadcrumb" aria-label="breadcrumb" style={{ marginBottom: '2rem' }}>
          <Link
            to={user.role === 'client' ? '/client-dashboard' : '/freelancer-dashboard'}
            className="breadcrumb-link"
          >
            Dashboard
          </Link>
          <span className="breadcrumb-current">
            <span className="breadcrumb-separator">&gt;</span>
            My Profile
          </span>
        </nav>

        <div className="card">
            <h2 className="mb-md">Build Your Profile</h2>
            <form onSubmit={handleSubmit}>
              
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="input-control" name="name" value={profileForm.name} onChange={handleChange} required />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input className="input-control" type="date" name="dateOfBirth" value={profileForm.dateOfBirth} onChange={handleChange} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input className="input-control" type="tel" name="phoneNumber" placeholder="+1..." value={profileForm.phoneNumber} onChange={handleChange} />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="input-control" name="address" placeholder="123 Main St..." value={profileForm.address} onChange={handleChange} />
              </div>

              {user.role === "freelancer" && (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                    <div className="form-group">
                      <label className="form-label">Preferred Work Category</label>
                      <input className="input-control" name="preferredCategory" placeholder="e.g. Graphic Design" value={profileForm.preferredCategory} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Expected Rate ($/hr)</label>
                      <input className="input-control" type="number" name="expectedRate" placeholder="e.g. 50" value={profileForm.expectedRate} onChange={handleChange} />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                    <div className="form-group">
                      <label className="form-label">Experience Level</label>
                      <select className="input-control" name="experience" value={profileForm.experience} onChange={handleChange}>
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Expert">Expert</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Availability</label>
                      <select className="input-control" name="availability" value={profileForm.availability} onChange={handleChange}>
                        <option value="Freelance">Freelance / Gig-based</option>
                        <option value="Part-time">Part-time</option>
                        <option value="Full-time">Full-time</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Tech Skills (comma separated)</label>
                    <input className="input-control" name="skills" placeholder="e.g. React, Node, Webpack" value={profileForm.skills} onChange={handleChange} />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Short Bio</label>
                    <textarea className="input-control" name="shortBio" rows="3" placeholder="Tell clients about yourself and what makes you unique..." value={profileForm.shortBio} onChange={handleChange} maxLength="500" />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                    <div className="form-group">
                      <label className="form-label">Portfolio Website (URL)</label>
                      <input className="input-control" type="url" name="portfolioLink" placeholder="https://..." value={profileForm.portfolioLink} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Resume Link (URL)</label>
                      <input className="input-control" type="url" name="resumeLink" placeholder="https://..." value={profileForm.resumeLink} onChange={handleChange} />
                    </div>
                  </div>
                </>
              )}

              <button className="btn btn-primary btn-block" type="submit">Save Profile</button>
            </form>
        </div>
      </main>
    </div>
  );
}

export default Profile;
