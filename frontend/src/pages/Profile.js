import React, { useEffect, useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const [theme, setTheme] = useState(document.documentElement.getAttribute('data-theme') || 'dark');
  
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
    profileImage: "",
  });

  const [portfolio, setPortfolio] = useState([]);
  const [newPortfolioItem, setNewPortfolioItem] = useState({ title: "", description: "", imageUrl: "" });
  const [reviews, setReviews] = useState([]);
  const [avgRating, setAvgRating] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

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
      if (dbUser.portfolio) setPortfolio(dbUser.portfolio);
      setAvgRating(dbUser.averageRating || 0);

      // Fetch reviews
      fetchReviews(dbUser._id, token);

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
          profileImage: dbUser.profileImage || "",
        });
      } else {
        setProfileForm(prev => ({ 
          ...prev, 
          name: dbUser.name || "",
          dateOfBirth: dbUser.dateOfBirth ? dbUser.dateOfBirth.split('T')[0] : "",
          phoneNumber: dbUser.phoneNumber || "",
          address: dbUser.address || "",
          profileImage: dbUser.profileImage || "",
        }));
      }
    } catch (err) {
      console.error(err);
      alert("Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async (userId, token = user?.token) => {
    try {
      const res = await axios.get(`http://localhost:5000/api/reviews/user/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setReviews(res.data.data || []);
    } catch (err) {
      console.error("Error fetching reviews:", err);
    }
  };

  const addPortfolioItem = () => {
    if (!newPortfolioItem.title || !newPortfolioItem.description) {
      alert("At least title and description are required for portfolio items.");
      return;
    }
    setPortfolio([...portfolio, { ...newPortfolioItem, _id: Date.now().toString() }]);
    setNewPortfolioItem({ title: "", description: "", imageUrl: "" });
  };

  const removePortfolioItem = (id) => {
    setPortfolio(portfolio.filter(item => item._id !== id));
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
      
      const payload = { ...profileForm, skills: skillsArray, portfolio };

      await axios.put("http://localhost:5000/api/auth/profile", payload, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      // Update local storage so navbar reflects changes immediately
      const updatedUser = { ...user, profileImage: payload.profileImage, name: payload.name };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      setUser(updatedUser);
      alert("Profile updated successfully!");
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to update profile");
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("image", file);

    try {
      const res = await axios.post("http://localhost:5000/api/auth/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${user.token}`,
        },
      });
      const imageUrl = res.data.data;
      setProfileForm({ ...profileForm, profileImage: imageUrl });
      
      // Update local user immediately too
      const updatedUser = { ...user, profileImage: imageUrl };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      setUser(updatedUser);
      
      alert("Image uploaded successfully!");
    } catch (err) {
      console.error(err);
      alert("Failed to upload image");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    navigate("/login");
  };

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("theme", newTheme);
    setTheme(newTheme);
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
                style={user.profileImage ? { backgroundImage: `url(${user.profileImage})`, backgroundSize: 'cover', backgroundPosition: 'center', color: 'transparent' } : {}}
              >
                {!user.profileImage && getInitial()}
              </div>
              <div className={`avatar-dropdown ${dropdownOpen ? "open" : ""}`}>
                <div className="avatar-dropdown-header">
                  <div className="dropdown-name">{user.name}</div>
                  <div className="dropdown-role">{user.role}</div>
                </div>
                <Link to="/profile" className="avatar-dropdown-item" onClick={() => setDropdownOpen(false)}>
                  👤 My Profile
                </Link>
                {user.role === 'freelancer' && (
                  <Link to="/freelancer-dashboard" state={{ activeTab: 'myProposals' }} className="avatar-dropdown-item" onClick={() => setDropdownOpen(false)}>
                    📝 My Proposals
                  </Link>
                )}
                <div className="avatar-dropdown-divider" />
                <button className="avatar-dropdown-item danger" onClick={() => { setShowLogoutModal(true); setDropdownOpen(false); }}>
                  🚪 Logout
                </button>
              </div>
            </div>
            <button 
              className="theme-switch-btn" 
              onClick={toggleTheme} 
              title="Toggle Theme"
              style={{ marginLeft: '0.5rem' }}
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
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

        <div className="card mb-lg">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div className="stats-icon" style={{ width: '60px', height: '60px', fontSize: '2rem' }}>⭐</div>
            <div>
              <h2 style={{ margin: 0 }}>{user.name}</h2>
              <div style={{ color: 'var(--color-primary)', fontWeight: 700, fontSize: '1.2rem' }}>
                {avgRating.toFixed(1)} / 5.0 Rating
              </div>
              <p className="text-muted" style={{ margin: 0 }}>Based on {reviews.length} client reviews</p>
            </div>
          </div>
        </div>

        <div className="card">
            <h2 className="mb-md">Build Your Profile</h2>
            <form onSubmit={handleSubmit}>
              
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="input-control" name="name" value={profileForm.name} onChange={handleChange} required />
              </div>
              
              <div className="form-group">
                <label className="form-label">Profile Picture</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                  <div 
                    className="avatar-circle" 
                    style={{ 
                      width: '80px', 
                      height: '80px', 
                      fontSize: '2rem',
                      backgroundImage: profileForm.profileImage ? `url(${profileForm.profileImage})` : 'none',
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      color: profileForm.profileImage ? 'transparent' : 'inherit'
                    }}
                  >
                    {!profileForm.profileImage && getInitial()}
                  </div>
                  <div style={{ flex: 1 }}>
                    <input 
                      type="file" 
                      id="profileImageInput" 
                      style={{ display: 'none' }} 
                      onChange={handleImageUpload} 
                      accept="image/*"
                    />
                    <button 
                      type="button" 
                      className="btn btn-outline btn-sm" 
                      onClick={() => document.getElementById('profileImageInput').click()}
                    >
                      Choose New Photo
                    </button>
                    <p className="text-muted" style={{ marginTop: '0.5rem', fontSize: '0.8rem' }}>
                      JPG, PNG or JPEG. Max size 10MB.
                    </p>
                  </div>
                </div>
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

                  <div className="portfolio-management" style={{ marginTop: '2rem', paddingTop: '2rem', borderTop: '1px solid var(--color-border)' }}>
                    <h3 className="mb-md">🖼️ Portfolio Gallery</h3>
                    
                    {/* Add New Item */}
                    <div className="card mb-md" style={{ background: 'rgba(255,255,255,0.02)' }}>
                      <h4 className="mb-sm" style={{ fontSize: '1rem' }}>Add New Work Sample</h4>
                      <div className="form-group">
                        <input 
                          className="input-control mb-sm" 
                          placeholder="Project Title" 
                          value={newPortfolioItem.title} 
                          onChange={(e) => setNewPortfolioItem({...newPortfolioItem, title: e.target.value})} 
                        />
                        <textarea 
                          className="input-control mb-sm" 
                          placeholder="Short description of your work..." 
                          value={newPortfolioItem.description} 
                          onChange={(e) => setNewPortfolioItem({...newPortfolioItem, description: e.target.value})} 
                          rows="2"
                        />
                        <input 
                          className="input-control mb-sm" 
                          placeholder="Image/Project URL (optional)" 
                          value={newPortfolioItem.imageUrl} 
                          onChange={(e) => setNewPortfolioItem({...newPortfolioItem, imageUrl: e.target.value})} 
                        />
                        <button type="button" className="btn btn-outline btn-sm" onClick={addPortfolioItem}>+ Add to Portfolio</button>
                      </div>
                    </div>

                    {/* Portfolio Grid */}
                    <div className="portfolio-grid">
                      {portfolio.map((item) => (
                        <div key={item._id} className="portfolio-item card">
                          <div className="portfolio-overlay" style={{ opacity: 1, position: 'relative', background: 'none', padding: 0 }}>
                            <h4 style={{ color: 'var(--color-primary)', fontSize: '0.95rem' }}>{item.title}</h4>
                            <p className="text-muted" style={{ fontSize: '0.8rem', margin: '0.5rem 0' }}>{item.description}</p>
                            <button 
                              type="button" 
                              className="btn btn-danger btn-sm" 
                              style={{ padding: '4px 8px', fontSize: '10px' }}
                              onClick={() => removePortfolioItem(item._id)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <button className="btn btn-primary btn-block" type="submit">Save Profile</button>
            </form>
        </div>
      </main>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '400px', textAlign: 'center' }}>
            <div className="modal-header" style={{ justifyContent: 'center' }}>
              <h3 style={{ margin: 0 }}>Exit Confirmation</h3>
            </div>
            <div style={{ padding: '1rem 0 2rem' }}>
              <p className="text-muted" style={{ fontSize: '1.1rem' }}>Are you sure you want to log out of the platform?</p>
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button className="btn btn-primary btn-block" onClick={handleLogout}>Yes, Log Out</button>
              <button className="btn btn-outline btn-block" onClick={() => setShowLogoutModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Profile;
