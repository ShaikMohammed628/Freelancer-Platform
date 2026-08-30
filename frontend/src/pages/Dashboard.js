import React, { useEffect, useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [newJob, setNewJob] = useState({ title: "", description: "", budget: "" });
  const [loading, setLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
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
    setUser(parsed);
    fetchJobs();
  }, [navigate]);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:5000/api/jobs", {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setJobs(res.data.data || []);
    } catch (err) {
      console.error(err);
      const message = err.response?.data?.message || "Failed to load jobs";
      alert(message);
    } finally {
      setLoading(false);
    }
  };

  const handlePostJob = async (e) => {
    e.preventDefault();

    try {
      await axios.post("http://localhost:5000/api/jobs", newJob, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      alert("Job posted successfully");
      setNewJob({ title: "", description: "", budget: "" });
      fetchJobs();
    } catch (err) {
      console.error(err);
      const message = err.response?.data?.message || 
                     (err.response?.data?.errors && err.response.data.errors[0]?.msg) ||
                     "Failed to post job";
      alert(message);
    }
  };

  const handleApply = async (jobId) => {
    const bid = window.prompt("Enter your bid amount (e.g. 500):");
    if (!bid) return;
    const message = window.prompt("Leave a short message for the client:", "");

    try {
      await axios.post("http://localhost:5000/api/proposals", {
        job: jobId,
        bidAmount: Number(bid),
        coverLetter: message || "",
      }, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      alert("Applied successfully");
    } catch (err) {
      console.error(err);
      const errorMessage = err.response?.data?.message || 
                          (err.response?.data?.errors && err.response.data.errors[0]?.msg) ||
                          "Failed to apply";
      alert(errorMessage);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    navigate("/login");
  };

  const getInitial = () => {
    return user?.name ? user.name.charAt(0).toUpperCase() : "?";
  };

  if (!user) return null;

  return (
    <div className="bg-body" style={{ minHeight: "100vh" }}>
      {/* Navbar */}
      <nav className="navbar">
        <div className="container navbar-container">
          <div className="navbar-brand">Freelancer</div>
          <div className="navbar-actions">
            <span className="navbar-username">{user.name}</span>
            <span className="badge" style={{ textTransform: "capitalize" }}>{user.role}</span>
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
                <div className="avatar-dropdown-divider" />
                <button className="avatar-dropdown-item danger" onClick={() => { setShowLogoutModal(true); setDropdownOpen(false); }}>
                  🚪 Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Layout */}
      <main className="container dashboard-layout">
        
        {/* Left Sidebar: Post a Job */}
        <aside>
          <div className="card" style={{ position: "sticky", top: "100px" }}>
            <h3 className="mb-md">Post a new job</h3>
            <form onSubmit={handlePostJob}>
              <div className="form-group">
                <label className="form-label">Job Title</label>
                <input
                  className="input-control"
                  name="title"
                  placeholder="e.g. Need a React Developer"
                  value={newJob.title}
                  onChange={(e) => setNewJob({ ...newJob, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="input-control"
                  name="description"
                  placeholder="Describe the project details..."
                  value={newJob.description}
                  onChange={(e) => setNewJob({ ...newJob, description: e.target.value })}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: "2rem" }}>
                <label className="form-label">Budget ($)</label>
                <input
                  className="input-control"
                  type="number"
                  name="budget"
                  placeholder="e.g. 500"
                  value={newJob.budget}
                  onChange={(e) => setNewJob({ ...newJob, budget: e.target.value })}
                  required
                />
              </div>
              <button className="btn btn-primary btn-block" type="submit">Post Job</button>
            </form>
          </div>
        </aside>

        {/* Right Feed: Available Jobs */}
        <section>
          <h2 className="mb-md">Available Jobs</h2>
          
          {loading ? (
            <div className="text-center text-muted" style={{ padding: "2rem" }}>Loading jobs...</div>
          ) : jobs.length === 0 ? (
            <div className="card text-center text-muted">
              No jobs posted yet. Be the first to post a job!
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
              {jobs.map((job) => (
                <div key={job._id} className="card">
                  <h3 style={{ fontSize: "1.25rem", color: "var(--color-primary)", marginBottom: "0.25rem" }}>
                    {job.title}
                  </h3>
                  
                  <div className="job-meta">
                    <span className="badge badge-money">
                      Budget: ${job.budget}
                    </span>
                    <span className="badge">
                      Posted by: {job.client?.name || "Unknown"}
                    </span>
                  </div>
                  
                  <p className="mb-md text-muted" style={{ lineHeight: 1.5 }}>
                    {job.description}
                  </p>
                  
                  <button className="btn btn-primary" onClick={() => handleApply(job._id)}>
                    Submit Proposal
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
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

export default Dashboard;
