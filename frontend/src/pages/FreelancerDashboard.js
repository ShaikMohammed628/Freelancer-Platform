import React, { useEffect, useState, useRef } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import axios from "axios";
import { io } from "socket.io-client";
import ChatWidget from "../components/ChatWidget";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line 
} from "recharts";

function FreelancerDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const [activeTab, setActiveTab] = useState(location.state?.activeTab || "findWork");

  // Analytics & Notifications State
  const [stats, setStats] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef(null);
  const socketRef = useRef(null);

  // Jobs state
  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [expandedJobs, setExpandedJobs] = useState({});
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const searchDebounceRef = useRef(null);

  // Proposals state
  const [myProposals, setMyProposals] = useState([]);
  const [loadingProposals, setLoadingProposals] = useState(false);

  // Reviews state
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  // Apply Modal state
  const [applyingTo, setApplyingTo] = useState(null);
  const [proposalForm, setProposalForm] = useState({
    bidAmount: "",
    estimatedDelivery: "",
    coverLetter: "",
    portfolioReference: "" // This will be used for "Relevant Projects/Links"
  });
  const [showSuccess, setShowSuccess] = useState(false);
  const [theme, setTheme] = useState(document.documentElement.getAttribute('data-theme') || 'dark');
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(e.target)) {
        setShowNotifications(false);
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
    if (parsed.role !== "freelancer") {
      navigate("/client-dashboard");
      return;
    }
    setUser(parsed);
    fetchJobs(parsed.token);
    fetchStats(parsed.token);
    fetchNotifications(parsed.token);

    // Socket.io Setup
    const socket = io("http://localhost:5000");
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join", parsed._id);
    });

    socket.on("new_notification", (notification) => {
      setNotifications(prev => [notification, ...prev]);
      setUnreadCount(prev => prev + 1);
    });

    return () => socket.disconnect();
  }, [navigate]);

  useEffect(() => {
    if (user && activeTab === "myProposals") {
      fetchMyProposals(user.token);
    }
    if (user && activeTab === "findWork") {
      fetchJobs(user.token, searchQuery, categoryFilter);
      fetchStats(user.token);
    }
    if (user && activeTab === "myReviews") {
      fetchReviews(user._id);
    }
  }, [activeTab, user]);

  const fetchReviews = async (userId) => {
    try {
      setLoadingReviews(true);
      const res = await axios.get(`http://localhost:5000/api/reviews/${userId}?role=Freelancer`);
      setReviews(res.data || []);
    } catch (err) {
      console.error("Error fetching reviews:", err);
    } finally {
      setLoadingReviews(false);
    }
  };
  const fetchStats = async (token = user?.token) => {
    const finalToken = token || user?.token;
    if (!finalToken) return;
    try {
      const res = await axios.get("http://localhost:5000/api/auth/stats", {
        headers: { Authorization: `Bearer ${finalToken}` }
      });
      setStats(res.data.data);
    } catch (err) {
      console.error("Error fetching stats:", err);
    }
  };

  const handleWalletAction = async (action, amount) => {
    if (!user?.token) return;
    try {
      const endpoint = action === 'deposit' ? '/api/wallet/deposit' : '/api/wallet/withdraw';
      await axios.post(`http://localhost:5000${endpoint}`, { amount: parseFloat(amount) }, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      alert(`${action.charAt(0).toUpperCase() + action.slice(1)} of $${amount} successful!`);
      fetchStats(user.token); // Refresh balance
    } catch (err) {
      console.error(`Error during ${action}:`, err);
      alert(err.response?.data?.message || `Failed to ${action}`);
    }
  };

  const fetchNotifications = async (token = user?.token) => {
    const finalToken = token || user?.token;
    if (!finalToken) return;
    try {
      const res = await axios.get("http://localhost:5000/api/notifications", {
        headers: { Authorization: `Bearer ${finalToken}` }
      });
      setNotifications(res.data);
      setUnreadCount(res.data.filter(n => !n.isRead).length);
    } catch (err) {
      console.error("Error fetching notifications:", err);
    }
  };

  const markNotificationRead = async (id) => {
    if (!user?.token) return;
    try {
      await axios.put(`http://localhost:5000/api/notifications/${id}/read`, {}, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setNotifications(notifications.map(n => n._id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error("Error marking notification read:", err);
    }
  };

  const fetchJobs = async (token = user?.token, search = "", category = "") => {
    const finalToken = token || user?.token;
    if (!finalToken) return;
    try {
      setLoadingJobs(true);
      const params = new URLSearchParams();
      if (search.trim()) params.append("search", search.trim());
      if (category.trim()) params.append("category", category.trim());
      const url = `http://localhost:5000/api/jobs${params.toString() ? '?' + params.toString() : ''}`;

      const res = await axios.get(url, {
        headers: { Authorization: `Bearer ${finalToken}` }
      });
      setJobs(res.data.data || []);
    } catch (err) {
      console.error(err);
      alert("Failed to load jobs");
    } finally {
      setLoadingJobs(false);
    }
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      fetchJobs(user?.token, value, categoryFilter);
    }, 400);
  };

  const handleCategoryChange = (value) => {
    setCategoryFilter(value);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      fetchJobs(user?.token, searchQuery, value);
    }, 400);
  };

  const fetchMyProposals = async (token = user?.token) => {
    const finalToken = token || user?.token;
    if (!finalToken) return;
    try {
      setLoadingProposals(true);
      const res = await axios.get("http://localhost:5000/api/proposals/my-proposals", {
        headers: { Authorization: `Bearer ${finalToken}` }
      });
      setMyProposals(res.data.data || []);
    } catch (err) {
      console.error(err);
      alert("Failed to load proposals");
    } finally {
      setLoadingProposals(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    fetchJobs(user.token, searchQuery, categoryFilter);
  };

  const toggleExpand = (jobId) => {
    setExpandedJobs(prev => ({ ...prev, [jobId]: !prev[jobId] }));
  };

  const handleApplyClick = (job) => {
    setApplyingTo(job);
    setProposalForm({
      bidAmount: job.budget || "",
      estimatedDelivery: "",
      coverLetter: "",
      portfolioReference: ""
    });
  };

  const handleProposalChange = (e) => {
    setProposalForm({ ...proposalForm, [e.target.name]: e.target.value });
  };

  const submitProposal = async (e) => {
    e.preventDefault();
    try {
      const payload = { job: applyingTo._id, ...proposalForm };
      await axios.post("http://localhost:5000/api/proposals", payload, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      
      setApplyingTo(null);
      setShowSuccess(true);
      
      // Auto-hide success message after 4 seconds
      setTimeout(() => setShowSuccess(false), 4000);

    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || "Failed to submit proposal");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handleNotificationClick = (n) => {
    markNotificationRead(n._id);
    setShowNotifications(false);
    if (n.type === 'job_update') {
      setActiveTab('myProposals');
    }
  };

  const getInitial = () => {
    return user?.name ? user.name.charAt(0).toUpperCase() : "?";
  };

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("theme", newTheme);
    setTheme(newTheme);
  };

  if (!user) return null;

  return (
    <div className="bg-body" style={{ minHeight: "100vh" }}>
      {/* Navbar */}
      <nav className="navbar">
        <div className="container navbar-container">
          <div className="navbar-brand">Freelancer Talent</div>
          <div className="navbar-actions">
            {/* Wallet Balance removed */}
            
            {/* Notification Bell */}
            <div className="notification-bell-wrapper" ref={notificationRef}>
              <div 
                className="notification-bell" 
                onClick={() => setShowNotifications(!showNotifications)}
                title="Notifications"
              >
                🔔
                {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
              </div>
              
              {showNotifications && (
                <div className="notification-dropdown">
                  <div className="notification-header">Notifications</div>
                  <div className="notification-body">
                    {notifications.length === 0 ? (
                      <div className="notification-empty">No new notifications</div>
                    ) : (
                      notifications.map(n => (
                        <div 
                          key={n._id} 
                          className={`notification-item ${!n.isRead ? 'unread' : ''}`}
                          onClick={() => handleNotificationClick(n)}
                        >
                          <div className="notification-text">{n.content}</div>
                          <div className="notification-time">{new Date(n.createdAt).toLocaleTimeString()}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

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
                <div 
                  className={`avatar-dropdown-item ${activeTab === 'myProposals' ? 'active' : ''}`}
                  onClick={() => { setActiveTab('myProposals'); setDropdownOpen(false); }}
                >
                  📝 My Proposals
                </div>
                <div 
                  className={`avatar-dropdown-item ${activeTab === 'myReviews' ? 'active' : ''}`}
                  onClick={() => { setActiveTab('myReviews'); setDropdownOpen(false); }}
                >
                  ⭐ My Reviews
                </div>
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

      <main className="container" style={{ padding: "2rem 1.5rem" }}>
         
        {/* Tabs */}
        <div className="tabs">
          <button
            className={`tab-btn ${activeTab === 'findWork' ? 'active' : ''}`}
            onClick={() => setActiveTab('findWork')}
          >
            🔍 Find Work
          </button>
          <button
            className={`tab-btn ${activeTab === 'myProposals' ? 'active' : ''}`}
            onClick={() => setActiveTab('myProposals')}
          >
            📝 My Proposals
          </button>
          <button
            className={`tab-btn ${activeTab === 'myReviews' ? 'active' : ''}`}
            onClick={() => setActiveTab('myReviews')}
          >
            ⭐ My Reviews
          </button>
        </div>

        {activeTab === 'findWork' && (
          <div className="dashboard-layout">
            {/* Sidebar */}
            <aside>
              <div className="card">
                <h3 className="mb-md">Search Filters</h3>
                <form onSubmit={handleSearchSubmit}>
                  <div className="form-group">
                    <label className="form-label">Search Keyword</label>
                    <input className="input-control" placeholder="e.g. React" value={searchQuery} onChange={(e) => handleSearchChange(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <input className="input-control" placeholder="e.g. Web Development" value={categoryFilter} onChange={(e) => handleCategoryChange(e.target.value)} />
                  </div>
                  <button type="submit" className="btn btn-primary btn-block">Search</button>
                  <button type="button" className="btn btn-outline btn-block" style={{ marginTop: '0.5rem' }} onClick={() => { setSearchQuery(""); setCategoryFilter(""); fetchJobs(user.token, "", ""); }}>Clear</button>
                </form>
              </div>
            </aside>

            {/* Job Listings */}
            <section>
              <h2 className="mb-md">Available Jobs</h2>
              {loadingJobs ? (
                <div className="text-muted">Loading jobs...</div>
              ) : jobs.length === 0 ? (
                <div className="card text-muted">No jobs found matching your criteria.</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                  {jobs.map(job => {
                    const isExpanded = expandedJobs[job._id];
                    return (
                    <div key={job._id} className="card card-accent-primary">
                      {/* Header */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem", flexWrap: "wrap" }}>
                        <div style={{ flex: 1 }}>
                          <h3 style={{ color: "var(--color-primary)", marginBottom: "0.25rem", fontSize: '1.2rem' }}>{job.title}</h3>
                          <div style={{ fontSize: '0.82rem', color: 'var(--color-text-light)', marginBottom: '0.75rem' }}>
                            Posted by {job.client?.name || "Unknown"} · {new Date(job.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                        <button className="btn btn-primary btn-sm" onClick={() => handleApplyClick(job)}>Apply Now</button>
                      </div>

                      {/* Tags */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
                        <span className="badge badge-money">💰 ${job.budget}</span>
                        {job.category && <span className="badge">📂 {job.category}</span>}
                        <span className="badge">📊 {job.experienceLevel}</span>
                        <span className="badge">🏠 {job.workType}</span>
                        {job.deadline && <span className="badge">📅 Deadline: {new Date(job.deadline).toLocaleDateString()}</span>}
                        {job.freelancersNeeded > 1 && <span className="badge">👥 {job.freelancersNeeded} needed</span>}
                      </div>

                      <p className="text-muted">{job.description}</p>

                      {/* Skills */}
                      {job.skillsRequired && job.skillsRequired.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem', marginTop: '1rem' }}>
                          {job.skillsRequired.map((skill, i) => (
                            <span key={i} className="skill-pill">{skill}</span>
                          ))}
                        </div>
                      )}

                      {/* Details Expansion */}
                      {job.detailedDescription && isExpanded && (
                        <div className="details-expand" style={{ marginBottom: '0.5rem' }}>
                          <strong style={{ fontSize: '0.9rem' }}>Detailed Requirements</strong>
                          <p className="text-muted" style={{ marginTop: '0.5rem', whiteSpace: 'pre-line' }}>{job.detailedDescription}</p>
                        </div>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' }}>
                        <div>
                          {/* Show More */}
                          {job.detailedDescription && (
                            <button
                              type="button"
                              className="show-more-btn"
                              onClick={() => toggleExpand(job._id)}
                              style={{ padding: 0 }}
                            >
                              {isExpanded ? '▲ Show Less' : '▼ Show More Details'}
                            </button>
                          )}
                        </div>
                        
                        {/* Applicant Count */}
                        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)', fontWeight: 500 }}>
                          Applied: {job.applicantCount || 0}
                        </div>
                      </div>
                    </div>
                  );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* Job Application Modal */}
        {applyingTo && (
          <div className="modal-backdrop">
            <div className="modal-content">
              <div className="modal-header">
                <h3 style={{ margin: 0, color: 'var(--color-primary)' }}>Apply for: {applyingTo.title}</h3>
                <button className="modal-close" onClick={() => setApplyingTo(null)}>×</button>
              </div>
              
              <div style={{ marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                  <span className="badge badge-money">💰 Budget: ${applyingTo.budget}</span>
                  <span className="badge">📊 {applyingTo.experienceLevel}</span>
                  <span className="badge">🏠 {applyingTo.workType}</span>
                </div>
                <p className="text-muted" style={{ fontSize: '0.9rem' }}>{applyingTo.description}</p>
              </div>

              <form onSubmit={submitProposal}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  <div className="form-group">
                    <label className="form-label">Your Bid ($) *</label>
                    <input type="number" className="input-control" name="bidAmount" value={proposalForm.bidAmount} onChange={handleProposalChange} required min="1" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Estimated Delivery *</label>
                    <input type="text" className="input-control" name="estimatedDelivery" placeholder="e.g. 2 weeks" value={proposalForm.estimatedDelivery} onChange={handleProposalChange} required />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Cover Letter *</label>
                  <textarea className="input-control" rows="5" name="coverLetter" placeholder="Describe why you're the best fit for this job..." value={proposalForm.coverLetter} onChange={handleProposalChange} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Relevant Projects *</label>
                  <textarea className="input-control" rows="3" name="portfolioReference" placeholder="Briefly describe your most relevant projects for this role..." value={proposalForm.portfolioReference} onChange={handleProposalChange} required />
                </div>
                <div style={{ display: "flex", gap: "1rem", marginTop: '1rem' }}>
                  <button type="submit" className="btn btn-primary btn-block">Submit Application</button>
                  <button type="button" className="btn btn-outline" onClick={() => setApplyingTo(null)}>Cancel</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Success Notification Popup */}
        <div className={`success-toast ${showSuccess ? 'show' : ''}`}>
          <div className="success-toast-icon">✓</div>
          <div className="success-toast-content">
            <div className="success-toast-title">Application Sent!</div>
            <div className="success-toast-message">Your proposal has been submitted successfully. Good luck!</div>
          </div>
        </div>

        {activeTab === 'myProposals' && (
          <div style={{ maxWidth: "800px", margin: "0 auto" }}>
            <h2 className="mb-md">Track Applications</h2>
            {loadingProposals ? (
              <div className="text-muted">Loading proposals...</div>
            ) : myProposals.length === 0 ? (
              <div className="card text-muted">You haven't submitted any proposals yet.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                {myProposals.map(prop => (
                  <div key={prop._id} className={`card ${prop.status === "Accepted" ? "card-accent-green" : prop.status === "Rejected" ? "card-accent-red" : ""}`}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
                      <div>
                        <h3 style={{ fontSize: "1.2rem", color: "var(--color-primary)" }}>{prop.job?.title || "Job Deleted"}</h3>
                        <div className="job-meta">
                          <span className="badge">Bid: ${prop.bidAmount}</span>
                          <span className="badge">Delivery: {prop.estimatedDelivery}</span>
                          <span className={`badge ${prop.status === "Accepted" ? "badge-success" : prop.status === "Rejected" ? "badge-danger" : ""}`}>Status: {prop.status}</span>
                        </div>
                      </div>
                      <div className="text-muted" style={{ fontSize: "0.85rem" }}>
                        Applied: {new Date(prop.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    {prop.status === "Accepted" && prop.job?.personalDetails && (
                      <div className="card-accent-green" style={{ marginTop: "1rem", padding: "1rem", borderRadius: "8px", background: "rgba(16, 185, 129, 0.1)" }}>
                        <strong style={{ color: "var(--color-success)", display: "block", marginBottom: "0.5rem" }}>📋 Client's Personal Details:</strong>
                        <p style={{ fontSize: "0.9rem", color: "var(--color-text-main)", whiteSpace: "pre-line" }}>{prop.job.personalDetails}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'myReviews' && (
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            <h2 className="mb-md">Client Feedback & Reviews</h2>
            {loadingReviews ? (
              <div className="text-center text-muted">Loading reviews...</div>
            ) : reviews.length === 0 ? (
              <div className="card text-center text-muted">No reviews yet. Keep working on projects!</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {reviews.map(review => (
                  <div key={review._id} className="card card-accent-primary">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                      <div style={{ fontWeight: 700, color: 'var(--color-primary)' }}>{review.from?.name || 'Client'}</div>
                      <div style={{ color: '#fbbf24' }}>
                        {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                      </div>
                    </div>

                    {/* Job Reference */}
                    {review.job && (
                      <div style={{ marginBottom: '1.25rem', padding: '0.75rem', borderRadius: '8px', backgroundColor: 'var(--color-bg-alt)', borderLeft: '3px solid var(--color-primary)' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                          Project: {review.job.title}
                        </div>
                      </div>
                    )}

                    <p className="text-muted" style={{ fontSize: '1rem', fontStyle: 'italic', marginBottom: '1rem' }}>
                      "{review.comment}"
                    </p>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-light)', borderTop: '1px solid var(--color-border)', paddingTop: '0.5rem' }}>
                      Reviewed on {new Date(review.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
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

      <ChatWidget user={user} socket={socketRef.current} />
    </div>
  );
}

export default FreelancerDashboard;
