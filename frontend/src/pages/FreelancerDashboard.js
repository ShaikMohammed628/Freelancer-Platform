import React, { useEffect, useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

function FreelancerDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const [activeTab, setActiveTab] = useState("findWork");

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

  // Apply Modal state
  const [applyingTo, setApplyingTo] = useState(null);
  const [proposalForm, setProposalForm] = useState({
    bidAmount: "",
    estimatedDelivery: "",
    coverLetter: "",
    portfolioReference: ""
  });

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
    if (parsed.role !== "freelancer") {
      navigate("/client-dashboard");
      return;
    }
    setUser(parsed);
    fetchJobs(parsed.token);
  }, [navigate]);

  useEffect(() => {
    if (user && activeTab === "myProposals") {
      fetchMyProposals();
    }
  }, [activeTab, user]);

  const fetchJobs = async (token = user?.token, search = "", category = "") => {
    if (!token) return;
    try {
      setLoadingJobs(true);
      const params = new URLSearchParams();
      // search across title, description AND skillsRequired on the backend
      if (search.trim()) params.append("search", search.trim());
      if (category.trim()) params.append("category", category.trim());
      const url = `http://localhost:5000/api/jobs${params.toString() ? '?' + params.toString() : ''}`;

      const res = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setJobs(res.data.data || []);
    } catch (err) {
      console.error(err);
      alert("Failed to load jobs");
    } finally {
      setLoadingJobs(false);
    }
  };

  // Debounced search — triggers 400ms after user stops typing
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

  const fetchMyProposals = async () => {
    try {
      setLoadingProposals(true);
      const res = await axios.get("http://localhost:5000/api/proposals/my-proposals", {
        headers: { Authorization: `Bearer ${user.token}` }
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
      alert("Proposal submitted successfully!");
      setApplyingTo(null);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || "Failed to submit proposal");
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
          <div className="navbar-brand">Freelancer Talent</div>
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

      <main className="container" style={{ padding: "2rem 1.5rem" }}>
         
        {/* Tabs */}
        <div className="tabs">
          <button
            className={`tab-btn ${activeTab === 'findWork' ? 'active' : ''}`}
            onClick={() => setActiveTab('findWork')}
          >
            Find Work
          </button>
          <button
            className={`tab-btn ${activeTab === 'myProposals' ? 'active' : ''}`}
            onClick={() => setActiveTab('myProposals')}
          >
            My Proposals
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
                        {job.deadline && <span className="badge">📅 {new Date(job.deadline).toLocaleDateString()}</span>}
                        {job.freelancersNeeded > 1 && <span className="badge">👥 {job.freelancersNeeded} needed</span>}
                      </div>

                      {/* Skills */}
                      {job.skillsRequired && job.skillsRequired.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
                          {job.skillsRequired.map((skill, i) => (
                            <span key={i} className="skill-pill">{skill}</span>
                          ))}
                        </div>
                      )}

                      <p className="text-muted">{job.description}</p>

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
                      
                      {/* Inline Apply Form */}
                      {applyingTo && applyingTo._id === job._id && (
                        <div className="proposal-form-container">
                          <h4 className="mb-md">Submit Proposal</h4>
                          <form onSubmit={submitProposal}>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                              <div className="form-group">
                                <label className="form-label">Bid Amount ($) *</label>
                                <input type="number" className="input-control" name="bidAmount" value={proposalForm.bidAmount} onChange={handleProposalChange} required min="1" />
                              </div>
                              <div className="form-group">
                                <label className="form-label">Estimated Delivery *</label>
                                <input type="text" className="input-control" name="estimatedDelivery" placeholder="e.g. 2 weeks" value={proposalForm.estimatedDelivery} onChange={handleProposalChange} required />
                              </div>
                            </div>
                            <div className="form-group">
                              <label className="form-label">Cover Letter *</label>
                              <textarea className="input-control" rows="4" name="coverLetter" placeholder="Why are you a good fit?" value={proposalForm.coverLetter} onChange={handleProposalChange} required />
                            </div>
                            <div className="form-group">
                              <label className="form-label">Relevant Portfolio Link</label>
                              <input type="url" className="input-control" name="portfolioReference" placeholder="https://..." value={proposalForm.portfolioReference} onChange={handleProposalChange} />
                            </div>
                            <div style={{ display: "flex", gap: "1rem" }}>
                              <button type="submit" className="btn btn-primary">Submit Proposal</button>
                              <button type="button" className="btn btn-outline" onClick={() => setApplyingTo(null)}>Cancel</button>
                            </div>
                          </form>
                        </div>
                      )}
                    </div>
                  );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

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
                          <span className={`badge ${prop.status === "Accepted" ? "badge-money" : ""}`}>Status: {prop.status}</span>
                        </div>
                      </div>
                      <div className="text-muted" style={{ fontSize: "0.85rem" }}>
                        Applied: {new Date(prop.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default FreelancerDashboard;
