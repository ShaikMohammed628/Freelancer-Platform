import React, { useEffect, useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

function ClientDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Job Form State
  const initialJobState = {
    title: "", description: "", detailedDescription: "", budget: "", deadline: "",
    category: "", experienceLevel: "Intermediate", freelancersNeeded: 1,
    workType: "Remote", skillsRequired: "", referenceLink: "", contactPreference: "Platform Chat",
  };
  const [jobForm, setJobForm] = useState(initialJobState);
  const [editingJobId, setEditingJobId] = useState(null);

  // Proposals State
  const [viewingProposalsFor, setViewingProposalsFor] = useState(null);
  const [proposals, setProposals] = useState([]);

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
    if (parsed.role !== "client") {
      navigate("/freelancer-dashboard");
      return;
    }
    setUser(parsed);
  }, [navigate]);

  useEffect(() => {
    if (user) {
      fetchMyJobs();
    }
  }, [user]);

  const fetchMyJobs = async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:5000/api/jobs/my-jobs", {
        headers: { Authorization: `Bearer ${user.token}` },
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
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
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
          <div className="navbar-brand">Freelancer Client Hub</div>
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
                <Link to="/profile" className="avatar-dropdown-item" onClick={() => setDropdownOpen(false)}>
                  👤 My Profile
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

      <main className="container" style={{ padding: "2rem 0", maxWidth: "900px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "2rem" }}>

        {/* Breadcrumbs */}
        <nav className="breadcrumb" aria-label="breadcrumb">
          <span
            className={viewingProposalsFor ? "breadcrumb-link" : "breadcrumb-current"}
            onClick={() => setViewingProposalsFor(null)}
          >
            Dashboard
          </span>
          {viewingProposalsFor && (
            <span className="breadcrumb-current">
              <span className="breadcrumb-separator">&gt;</span>
              Review Proposals
            </span>
          )}
        </nav>

        {!viewingProposalsFor && (
          <div>
          <div className="card">
            <h3 className="mb-md">{editingJobId ? "Edit Job Posting" : "Post a New Project"}</h3>
            <form onSubmit={handleSubmitJob}>
              <div className="form-group">
                <label className="form-label">Project Title *</label>
                <input className="input-control" name="title" value={jobForm.title} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <input className="input-control" name="category" placeholder="e.g. Web Development" value={jobForm.category} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label className="form-label">Short Description *</label>
                <input className="input-control" name="description" placeholder="Brief summary" value={jobForm.description} onChange={handleChange} required maxLength="300" />
              </div>
              <div className="form-group">
                <label className="form-label">Detailed Requirements *</label>
                <textarea className="input-control" name="detailedDescription" rows="4" value={jobForm.detailedDescription} onChange={handleChange} required />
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

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div className="form-group">
                  <label className="form-label">Experience Level</label>
                  <select className="input-control" name="experienceLevel" value={jobForm.experienceLevel} onChange={handleChange}>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Expert">Expert</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Work Type *</label>
                  <select className="input-control" name="workType" value={jobForm.workType} onChange={handleChange} required>
                    <option value="Remote">Remote</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="On-site">On-site</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Required Skills (comma separated) *</label>
                <input className="input-control" name="skillsRequired" placeholder="React, Node.js, Design" value={jobForm.skillsRequired} onChange={handleChange} required />
              </div>

              <button className="btn btn-primary btn-block" type="submit">
                {editingJobId ? "Save Changes" : "Post Project"}
              </button>
              {editingJobId && (
                <button type="button" className="btn btn-outline btn-block" style={{ marginTop: "1rem" }} onClick={() => { setEditingJobId(null); setJobForm(initialJobState); }}>
                  Cancel Edit
                </button>
              )}
            </form>
          </div>
        </div>
        )}

        {/* Jobs & Proposals */}
        <section>
          {viewingProposalsFor ? (
            <div>
              <h2 className="mb-md">Review Proposals</h2>
              {proposals.length === 0 ? (
                <div className="card text-muted">No proposals received yet.</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                  {proposals.map(prop => (
                    <div key={prop._id} className={`card ${prop.status === "Accepted" ? "card-accent-green" : prop.status === "Rejected" ? "card-accent-red" : ""}`}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
                        <div>
                          <h3 style={{ fontSize: "1.1rem" }}>{prop.freelancer?.name}</h3>
                          <div className="job-meta">
                            <span className="badge">Bid: ${prop.bidAmount}</span>
                            <span className="badge">Delivery: {prop.estimatedDelivery}</span>
                            <span className={`badge ${prop.status === "Accepted" ? "badge-money" : ""}`}>Status: {prop.status}</span>
                          </div>
                        </div>
                        {prop.status === "Pending" && (
                          <div style={{ display: "flex", gap: "0.5rem" }}>
                            <button className="btn btn-primary btn-sm" onClick={() => handleUpdateProposalStatus(prop._id, "Accepted")}>Accept</button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleUpdateProposalStatus(prop._id, "Rejected")}>Reject</button>
                          </div>
                        )}
                      </div>
                      <p className="text-muted" style={{ marginTop: "1rem" }}><strong style={{ color: "var(--color-text-main)" }}>Cover Letter:</strong><br/>{prop.coverLetter}</p>
                      {prop.portfolioReference && (
                        <p className="text-muted" style={{ marginTop: "0.5rem" }}>
                          <strong style={{ color: "var(--color-text-main)" }}>Portfolio/Ref:</strong> <a href={prop.portfolioReference} target="_blank" rel="noreferrer">{prop.portfolioReference}</a>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <h2 className="mb-md">My Posted Jobs</h2>
              {loading ? (
                <div className="text-center text-muted">Loading...</div>
              ) : jobs.length === 0 ? (
                <div className="card text-center text-muted">You haven't posted any jobs yet.</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                  {jobs.map(job => (
                    <div key={job._id} className="card">
                      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
                        <h3 style={{ color: "var(--color-primary)" }}>{job.title}</h3>
                        <div style={{ display: "flex", gap: "0.5rem" }}>
                          <button className="btn btn-outline btn-sm" onClick={() => handleEdit(job)}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(job._id)}>Delete</button>
                        </div>
                      </div>
                      <div className="job-meta">
                        <span className="badge badge-money">${job.budget}</span>
                        <span className="badge">{job.category}</span>
                        <span className="badge">{job.workType}</span>
                        <span className="badge badge-clickable notif-btn-wrapper" onClick={() => handleViewProposals(job._id)}>
                          View Proposals →
                          {job.hasUnseenProposals && <span className="notif-dot"></span>}
                        </span>
                      </div>
                      <p className="text-muted">{job.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default ClientDashboard;
