import React, { useEffect, useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { io } from "socket.io-client";
import ChatWidget from "../components/ChatWidget";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line 
} from "recharts";

function ClientDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const [theme, setTheme] = useState(document.documentElement.getAttribute('data-theme') || 'dark');
  const [activeTab, setActiveTab] = useState("manageJobs");

  // Analytics & Notifications State
  const [stats, setStats] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef(null);
  const socketRef = useRef(null);

  // Review State
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "", to: "", toModel: "Freelancer", job: "" });

  // Job Form State
  const initialJobState = {
    title: "", description: "", detailedDescription: "", budget: "", deadline: "",
    category: "", experienceLevel: "1-2 years", freelancersNeeded: 1,
    workType: "Remote", skillsRequired: "", referenceLink: "", contactPreference: "Platform Chat",
    personalDetails: "",
  };
  const [jobForm, setJobForm] = useState(initialJobState);
  const [editingJobId, setEditingJobId] = useState(null);

  // Proposals State
  const [viewingProposalsFor, setViewingProposalsFor] = useState(null);
  const [proposals, setProposals] = useState([]);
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
    if (parsed.role !== "client") {
      navigate("/freelancer-dashboard");
      return;
    }
    setUser(parsed);
    fetchMyJobs(parsed.token);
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
    if (user && activeTab === "manageJobs") {
      fetchMyJobs(user.token);
      fetchStats(user.token);
    }
  }, [activeTab, user]);

  const fetchStats = async (token = user?.token) => {
    if (!token) return;
    try {
      const res = await axios.get("http://localhost:5000/api/auth/stats", {
        headers: { Authorization: `Bearer ${token}` }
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
    if (!token) return;
    try {
      const res = await axios.get("http://localhost:5000/api/notifications", {
        headers: { Authorization: `Bearer ${token}` }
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

  const fetchMyJobs = async (token = user?.token) => {
    const finalToken = token || user?.token;
    if (!finalToken) return;
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:5000/api/jobs/my-jobs", {
        headers: { Authorization: `Bearer ${finalToken}` },
      });
      setJobs(res.data.data || []);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to load jobs");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setJobForm({ ...jobForm, [e.target.name]: e.target.value });
  };

  const handleSubmitJob = async (e) => {
    e.preventDefault();
    if (!user?.token) return;
    try {
      const skillsArray = jobForm.skillsRequired
        ? jobForm.skillsRequired.split(",").map(s => s.trim()).filter(Boolean)
        : [];
      
      const payload = { ...jobForm, skillsRequired: skillsArray };

      if (editingJobId) {
        await axios.put(`http://localhost:5000/api/jobs/${editingJobId}`, payload, {
          headers: { Authorization: `Bearer ${user.token}` },
        });
        alert("Job updated successfully!");
      } else {
        await axios.post("http://localhost:5000/api/jobs", payload, {
          headers: { Authorization: `Bearer ${user.token}` },
        });
        alert("Job posted successfully!");
      }
      
      setJobForm(initialJobState);
      setEditingJobId(null);
      fetchMyJobs();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || (err.response?.data?.errors && err.response.data.errors[0]?.msg) || "Failed to save job");
    }
  };

  const handleEdit = (job) => {
    setEditingJobId(job._id);
    setJobForm({
      title: job.title || "",
      description: job.description || "",
      detailedDescription: job.detailedDescription || "",
      budget: job.budget || "",
      deadline: job.deadline ? job.deadline.split('T')[0] : "",
      category: job.category || "",
      experienceLevel: job.experienceLevel || "Intermediate",
      freelancersNeeded: job.freelancersNeeded || 1,
      workType: job.workType || "Remote",
      skillsRequired: job.skillsRequired ? job.skillsRequired.join(", ") : "",
      referenceLink: job.referenceLink || "",
      contactPreference: job.contactPreference || "Platform Chat",
      personalDetails: job.personalDetails || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!user?.token) return;
    if (!window.confirm("Are you sure you want to delete this job?")) return;
    try {
      await axios.delete(`http://localhost:5000/api/jobs/${id}`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      fetchMyJobs();
    } catch (err) {
      console.error(err);
      alert("Failed to delete job");
    }
  };

  const handleViewProposals = async (jobId) => {
    if (!user?.token) return;
    try {
      const res = await axios.get(`http://localhost:5000/api/proposals/job/${jobId}`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      setProposals(res.data.data || []);
      setViewingProposalsFor(jobId);
      
      // Remove unseen status locally so the red dot immediately disappears
      setJobs(prevJobs => prevJobs.map(job => 
        job._id === jobId ? { ...job, hasUnseenProposals: false } : job
      ));
    } catch (err) {
      console.error(err);
      alert("Failed to load proposals");
    }
  };

  const handleUpdateProposalStatus = async (proposalId, status) => {
    if (!user?.token) return;
    try {
      await axios.put(`http://localhost:5000/api/proposals/${proposalId}/status`, { status }, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      alert(`Proposal ${status.toLowerCase()}!`);
      handleViewProposals(viewingProposalsFor);
    } catch (err) {
      console.error(err);
      alert("Failed to update status");
    }
  };

  const handleSubmitReview = async (e) => {
    if (!user?.token) return;
    e.preventDefault();
    try {
      await axios.post("http://localhost:5000/api/reviews", reviewForm, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setShowReviewModal(false);
      alert("Review submitted successfully!");
    } catch (err) {
      console.error(err);
      alert("Failed to submit review");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handleNotificationClick = (n) => {
    markNotificationRead(n._id);
    setShowNotifications(false);
    if (n.type === 'proposal' && n.relatedId) {
      setActiveTab('manageJobs');
      handleViewProposals(n.relatedId);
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
      {/* Navbar omitted for brevity, keeping existing navbar */}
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
                  className={`avatar-dropdown-item ${activeTab === 'manageJobs' ? 'active' : ''}`}
                  onClick={() => { setActiveTab('manageJobs'); setDropdownOpen(false); }}
                >
                  💼 Manage My Jobs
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

      <main className="container" style={{ padding: "2rem 1.5rem", maxWidth: "1000px", margin: "0 auto" }}>
        
        {/* Breadcrumbs */}
        {(activeTab === 'manageJobs' || viewingProposalsFor) && (
          <nav className="breadcrumb mb-md" aria-label="breadcrumb">
            <span
              className={viewingProposalsFor ? "breadcrumb-link" : "breadcrumb-current"}
              onClick={() => setViewingProposalsFor(null)}
            >
              Manage Jobs
            </span>
            {viewingProposalsFor && (
              <span className="breadcrumb-current">
                <span className="breadcrumb-separator">&nbsp;&gt;&nbsp;</span>
                Review Proposals
              </span>
            )}
          </nav>
        )}

        {/* Tabs */}
        <div className="tabs">
          <button
            className={`tab-btn ${activeTab === 'manageJobs' ? 'active' : ''}`}
            onClick={() => { setActiveTab('manageJobs'); setViewingProposalsFor(null); }}
          >
            💼 My Jobs & Proposals
          </button>
        </div>

        {activeTab === 'manageJobs' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {viewingProposalsFor ? (
              <section>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <h2 style={{ margin: 0 }}>Review Proposals</h2>
                  <button className="btn btn-outline btn-sm" onClick={() => setViewingProposalsFor(null)}>← Back to Jobs</button>
                </div>
                
                {proposals.length === 0 ? (
                  <div className="card text-muted">No proposals received yet.</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                    {proposals.map(prop => (
                      <div key={prop._id} className={`card ${prop.status === "Accepted" ? "card-accent-green" : prop.status === "Rejected" ? "card-accent-red" : ""}`}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
                          <div>
                            <h3 style={{ fontSize: "1.2rem", color: 'var(--color-primary)' }}>{prop.freelancer?.name}</h3>
                            <div className="job-meta">
                              <span className="badge badge-money">Bid: ${prop.bidAmount}</span>
                              <span className="badge">Delivery: {prop.estimatedDelivery}</span>
                              <span className={`badge ${prop.status === "Accepted" ? "badge-success" : prop.status === "Rejected" ? "badge-danger" : ""}`}>
                                {prop.status}
                              </span>
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: "0.5rem" }}>
                            {prop.status === "Accepted" && (
                              <button 
                                className="btn btn-primary btn-sm" 
                                onClick={() => {
                                  setReviewForm({ ...reviewForm, to: prop.freelancer?._id, job: prop.job });
                                  setShowReviewModal(true);
                                }}
                              >
                                ⭐ Leave Review
                              </button>
                            )}
                            {prop.status === "Pending" && (
                              <>
                                <button className="btn btn-primary btn-sm" onClick={() => handleUpdateProposalStatus(prop._id, "Accepted")}>Accept</button>
                                <button className="btn btn-danger btn-sm" onClick={() => handleUpdateProposalStatus(prop._id, "Rejected")}>Reject</button>
                              </>
                            )}
                          </div>
                        </div>
                        <div style={{ marginTop: '1.25rem', padding: '1rem', backgroundColor: 'var(--color-bg-alt)', borderRadius: '8px' }}>
                          <strong style={{ color: "var(--color-text-main)", fontSize: '0.9rem', display: 'block', marginBottom: '0.5rem' }}>Cover Letter:</strong>
                          <p className="text-muted" style={{ whiteSpace: 'pre-line', fontSize: '0.95rem', marginBottom: '1rem' }}>{prop.coverLetter}</p>
                          
                          {prop.portfolioReference && (
                            <>
                              <strong style={{ color: "var(--color-text-main)", fontSize: '0.9rem', display: 'block', marginBottom: '0.5rem', borderTop: '1px solid var(--color-border)', paddingTop: '0.75rem' }}>Relevant Projects:</strong>
                              <p className="text-muted" style={{ whiteSpace: 'pre-line', fontSize: '0.95rem' }}>{prop.portfolioReference}</p>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ) : (
              <>
                <section id="job-form-section" className="card" style={{ borderTop: '4px solid var(--color-primary)' }}>
                  <h3 className="mb-md">{editingJobId ? "Edit Job Posting" : "Post a New Project"}</h3>
                  <form onSubmit={handleSubmitJob}>
                    <div className="form-group">
                      <label className="form-label">Project Title *</label>
                      <input className="input-control" name="title" placeholder="e.g. Build a Landing Page" value={jobForm.title} onChange={handleChange} required />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div className="form-group">
                        <label className="form-label">Category *</label>
                        <input className="input-control" name="category" placeholder="e.g. Web Development" value={jobForm.category} onChange={handleChange} required />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Experience Level *</label>
                        <select className="input-control" name="experienceLevel" value={jobForm.experienceLevel} onChange={handleChange}>
                          <option value="0-1 years">0-1 years</option>
                          <option value="1-2 years">1-2 years</option>
                          <option value="3-4 years">3-4 years</option>
                          <option value="5+ years">5+ years</option>
                        </select>
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Short Description *</label>
                      <input className="input-control" name="description" placeholder="Brief summary for job list" value={jobForm.description} onChange={handleChange} required maxLength="300" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Detailed Requirements *</label>
                      <textarea className="input-control" name="detailedDescription" rows="4" placeholder="Detailed scope of work..." value={jobForm.detailedDescription} onChange={handleChange} required />
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                      <div className="form-group">
                        <label className="form-label">Budget ($) *</label>
                        <input type="number" className="input-control" name="budget" value={jobForm.budget} onChange={handleChange} required min="1" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Deadline *</label>
                        <input type="date" className="input-control" name="deadline" value={jobForm.deadline} onChange={handleChange} required />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Required Skills (Comma separated) *</label>
                      <input className="input-control" name="skillsRequired" placeholder="e.g. React, Node.js, MongoDB" value={jobForm.skillsRequired} onChange={handleChange} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Personal Details (Private) *</label>
                      <textarea className="input-control" name="personalDetails" rows="3" placeholder="Contact info or private instructions revealed ONLY to accepted freelancers" value={jobForm.personalDetails} onChange={handleChange} required />
                    </div>
                    <div style={{ display: 'flex', gap: '1rem' }}>
                      <button className="btn btn-primary btn-block" type="submit">
                        {editingJobId ? "Save Changes" : "Post Project"}
                      </button>
                      {editingJobId && (
                        <button className="btn btn-outline" type="button" onClick={() => { setEditingJobId(null); setJobForm(initialJobState); }}>Cancel Edit</button>
                      )}
                    </div>
                  </form>
                </section>

                <section style={{ marginTop: '3rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h2 style={{ margin: 0 }}>My Posted Jobs & Proposals</h2>
                    <button className="btn btn-primary btn-sm" onClick={() => {
                      setEditingJobId(null);
                      setJobForm(initialJobState);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}>+ Post Another Job</button>
                  </div>

                  {loading ? (
                    <div className="text-center text-muted">Loading...</div>
                  ) : jobs.length === 0 ? (
                    <div className="card text-center text-muted">You haven't posted any jobs yet.</div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                      {jobs.map(job => (
                        <div key={job._id} className="card job-list-card">
                          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", marginBottom: '1rem' }}>
                            <div>
                              <h3 style={{ color: "var(--color-primary)", margin: 0, fontSize: '1.3rem' }}>{job.title}</h3>
                              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                                Posted on {new Date(job.createdAt).toLocaleDateString()}
                              </div>
                            </div>
                            <div style={{ display: "flex", gap: "0.5rem" }}>
                              <button className="btn btn-outline btn-sm" onClick={() => handleEdit(job)}>Edit</button>
                              <button className="btn btn-danger btn-sm" onClick={() => handleDelete(job._id)}>Delete</button>
                            </div>
                          </div>
                          
                          <div className="job-meta" style={{ marginBottom: '1rem' }}>
                            <span className="badge badge-money" style={{ fontSize: '1rem', padding: '0.4rem 0.8rem' }}>💰 ${job.budget}</span>
                            <span className="badge">{job.category}</span>
                            <span className="badge">📊 {job.experienceLevel}</span>
                          </div>

                          <p className="text-muted mb-md" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {job.description}
                          </p>
                          
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--color-border)', paddingTop: '1rem', marginTop: '0.5rem' }}>
                            <div style={{ fontSize: '0.9rem', fontWeight: 500 }}>
                              👥 {job.applicantCount || 0} Proposals received
                              {job.hasUnseenProposals && <span className="notification-dot" style={{ position: 'relative', display: 'inline-block', marginLeft: '8px', top: '-1px' }}></span>}
                            </div>
                            <button className="btn btn-primary btn-sm" onClick={() => handleViewProposals(job._id)}>
                              View Proposals →
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        )}
      </main>

      {/* Review Modal */}
      {showReviewModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3>Leave a Review</h3>
              <button className="modal-close" onClick={() => setShowReviewModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmitReview}>
              <div className="form-group">
                <label className="form-label">Rating (1-5)</label>
                <select 
                  className="input-control" 
                  value={reviewForm.rating} 
                  onChange={(e) => setReviewForm({...reviewForm, rating: e.target.value})}
                >
                  <option value="5">5 - Excellent</option>
                  <option value="4">4 - Very Good</option>
                  <option value="3">3 - Good</option>
                  <option value="2">2 - Fair</option>
                  <option value="1">1 - Poor</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Comment</label>
                <textarea 
                  className="input-control" 
                  rows="4" 
                  placeholder="Share your experience working with this freelancer..." 
                  value={reviewForm.comment} 
                  onChange={(e) => setReviewForm({...reviewForm, comment: e.target.value})}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary btn-block">Submit Review</button>
            </form>
          </div>
        </div>
      )}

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

export default ClientDashboard;
