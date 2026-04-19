import { useState, useEffect } from 'react'
import Navbar from '../components/Navbar'
import { useNavigate } from 'react-router-dom'
import { createIdea, getMyIdeas, updateIdea, getApplicants, createChatGroup } from '../services/ideaService'

const statusColor = { Open: '#057642', 'In Progress': '#b45309', Closed: '#c0392b' }

const mapIdea = (i) => ({
  id: i.ideaId,
  title: i.title,
  description: i.description,
  skills: i.requiredSkills,
  status: i.status,
  applicants: 0,
  date: new Date(i.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
})

export default function OwnerDashboard() {
  const navigate = useNavigate()
  const [ideas, setIdeas] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ title: '', description: '', skills: '' })
  const [applicantsModal, setApplicantsModal] = useState(null)
  const [applicantsLoading, setApplicantsLoading] = useState(false)
  const [selectedUserIds, setSelectedUserIds] = useState([])
  const [creatingGroup, setCreatingGroup] = useState(false)

  useEffect(() => {
    getMyIdeas().then(async ({ data }) => {
      const mapped = data.map(mapIdea)
      setIdeas(mapped)
      const counts = await Promise.all(mapped.map(idea => getApplicants(idea.id).then(r => ({ id: idea.id, count: r.data.length })).catch(() => ({ id: idea.id, count: 0 }))))
      setIdeas(prev => prev.map(idea => ({ ...idea, applicants: counts.find(c => c.id === idea.id)?.count ?? 0 })))
    }).catch(console.error)
  }, [])

  const openApplicants = async (idea) => {
    setApplicantsLoading(true)
    setSelectedUserIds([])
    setApplicantsModal({ ideaId: idea.id, ideaTitle: idea.title, list: [] })
    try {
      const { data } = await getApplicants(idea.id)
      setApplicantsModal({ ideaId: idea.id, ideaTitle: idea.title, list: data })
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to load applicants')
      setApplicantsModal(null)
    } finally {
      setApplicantsLoading(false)
    }
  }

  const handleCreateGroup = async () => {
    if (!selectedUserIds.length) return
    setCreatingGroup(true)
    try {
      await createChatGroup({
        ideaId: applicantsModal.ideaId,
        groupName: applicantsModal.ideaTitle,
        userIds: selectedUserIds,
      })
      setApplicantsModal(null)
      navigate('/chat')
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create group')
    } finally {
      setCreatingGroup(false)
    }
  }

  const toggleUser = (userId) => {
    setSelectedUserIds(prev => prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId])
  }

  const openEdit = (idea) => {
    setEditingId(idea.id)
    setForm({ title: idea.title, description: idea.description, skills: idea.skills.join(', ') })
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingId(null)
    setForm({ title: '', description: '', skills: '' })
  }

  const handlePost = async (e) => {
    e.preventDefault()
    const requiredSkills = form.skills.split(',').map(s => s.trim()).filter(Boolean)
    try {
      if (editingId) {
        const { data } = await updateIdea({ ideaId: editingId, title: form.title, description: form.description, requiredSkills })
        setIdeas(ideas.map(i => i.id === editingId ? { ...i, title: data.title, description: data.description, skills: requiredSkills, status: data.status } : i))
      } else {
        const { data } = await createIdea({ title: form.title, description: form.description, requiredSkills })
        const newIdea = {
          id: data.ideaId,
          title: data.title,
          description: data.description,
          skills: requiredSkills,
          status: 'Open',
          applicants: 0,
          date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        }
        setIdeas([newIdea, ...ideas])
      }
      closeModal()
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save idea')
    }
  }

  return (
    <div className="dashboard-root">
      <Navbar role="IdeaOwner" />

      <div className="dashboard-layout">
        {/* Left Sidebar */}
        <aside className="sidebar-left">
          <div className="profile-card">
            <div className="profile-avatar">👤</div>
            <div className="profile-name">Idea Owner</div>
            <div className="profile-role">💡 Idea Owner</div>
            <div className="profile-stats">
              <div className="stat"><span>{ideas.length}</span><small>Ideas Posted</small></div>
              <div className="stat"><span>{ideas.reduce((a, i) => a + i.applicants, 0)}</span><small>Applicants</small></div>
            </div>
          </div>
          <div className="sidebar-card">
            <div className="sidebar-card-title">Quick Links</div>
            <ul className="sidebar-links">
              <li>📋 My Ideas</li>
              <li>👥 Applicants</li>
              <li>📊 Analytics</li>
              <li>⚙️ Settings</li>
            </ul>
          </div>
        </aside>

        {/* Main Feed */}
        <main className="feed">
          {/* Post Idea Box */}
          <div className="post-box">
            <div className="post-box-avatar">👤</div>
            <button className="post-box-trigger" onClick={() => setShowModal(true)}>
              Share a new idea...
            </button>
          </div>

          <div className="feed-section-title">Your Posted Ideas</div>

          {ideas.map(idea => (
            <div key={idea.id} className="idea-card">
              <div className="idea-card-header">
                <div>
                  <h3 className="idea-title">{idea.title}</h3>
                  <span className="idea-date">{idea.date}</span>
                </div>
                <span className="idea-status" style={{ color: statusColor[idea.status] }}>● {idea.status}</span>
              </div>
              <p className="idea-desc">{idea.description}</p>
              <div className="idea-skills">
                {idea.skills.map(s => <span key={s} className="skill-tag">{s}</span>)}
              </div>
              <div className="idea-footer">
                <span className="idea-applicants">👥 {idea.applicants} applicant{idea.applicants !== 1 ? 's' : ''}</span>
                <div className="idea-actions">
                  <button className="btn-outline" onClick={() => openApplicants(idea)}>View Applicants</button>
                  <button className="btn-outline" onClick={() => openEdit(idea)}>Edit</button>
                </div>
              </div>
            </div>
          ))}
        </main>

        {/* Right Sidebar */}
        <aside className="sidebar-right">
          <div className="sidebar-card">
            <div className="sidebar-card-title">💡 Tips for Idea Owners</div>
            <ul className="tips-list">
              <li>Be specific about required skills</li>
              <li>Describe the problem you're solving</li>
              <li>Respond to applicants quickly</li>
              <li>Update idea status regularly</li>
            </ul>
          </div>
          <div className="sidebar-card">
            <div className="sidebar-card-title">📈 Activity</div>
            <div className="activity-item">🔔 4 new applicants this week</div>
            <div className="activity-item">👁 23 profile views</div>
            <div className="activity-item">💬 2 unread messages</div>
          </div>
        </aside>
      </div>

      {/* Post Idea Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingId ? 'Edit Idea' : 'Post a New Idea'}</h3>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>
            <form onSubmit={handlePost} className="modal-form">
              <div className="form-group">
                <label>Idea Title</label>
                <input
                  type="text"
                  placeholder="e.g. EcoTrack App"
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  placeholder="Describe your idea, the problem it solves..."
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  rows={4}
                  required
                />
              </div>
              <div className="form-group">
                <label>Required Skills <small>(comma separated)</small></label>
                <input
                  type="text"
                  placeholder="e.g. React, Node.js, UI Design"
                  value={form.skills}
                  onChange={e => setForm({ ...form, skills: e.target.value })}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-outline" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn-primary">{editingId ? 'Update Idea' : 'Post Idea'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {applicantsModal && (
        <div className="modal-overlay" onClick={() => setApplicantsModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3>Applicants — {applicantsModal.ideaTitle}</h3>
              <button className="modal-close" onClick={() => setApplicantsModal(null)}>✕</button>
            </div>
            <div className="modal-form">
              {applicantsLoading ? (
                <p>Loading...</p>
              ) : applicantsModal.list.length === 0 ? (
                <p>No applicants yet.</p>
              ) : (
                applicantsModal.list.map(a => (
                  <div key={a.userId} style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '12px', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                        <input type="checkbox" checked={selectedUserIds.includes(a.userId)} onChange={() => toggleUser(a.userId)} />
                        <strong>{a.fullName}</strong>
                      </label>
                      <span style={{ fontSize: '13px', color: '#057642' }}>{a.matchPercentage}% match</span>
                    </div>
                    <div style={{ fontSize: '13px', color: '#6b7280', margin: '4px 0' }}>
                      Status: {a.status} · Applied: {new Date(a.appliedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                    <div className="idea-skills" style={{ marginTop: '6px' }}>
                      {a.skills.map(s => <span key={s} className="skill-tag">{s}</span>)}
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="modal-footer">
              <button className="btn-outline" onClick={() => setApplicantsModal(null)}>Close</button>
              {applicantsModal.list.length > 0 && (
                <button className="btn-primary" onClick={handleCreateGroup} disabled={!selectedUserIds.length || creatingGroup}>
                  {creatingGroup ? 'Creating...' : '💬 Create Group'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
