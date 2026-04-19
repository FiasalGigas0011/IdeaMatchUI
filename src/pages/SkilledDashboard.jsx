import { useState, useEffect } from 'react'
import Navbar from '../components/Navbar'
import { uploadCV, addSkills, getMySkills, editSkills, getMatchedIdeas, applyToIdea, checkApplication } from '../services/ideaService'

export default function SkilledDashboard() {
  const [applied, setApplied] = useState([])
  const [opportunities, setOpportunities] = useState([])
  const [cvUploaded, setCvUploaded] = useState(false)
  const [cvName, setCvName] = useState('')
  const [cvLoading, setCvLoading] = useState(false)
  const [mySkills, setMySkills] = useState([])
  const [showSkillModal, setShowSkillModal] = useState(false)
  const [skillModalMode, setSkillModalMode] = useState('add')
  const [skillInput, setSkillInput] = useState('')
  const [skillLoading, setSkillLoading] = useState(false)
  const [selectedIdea, setSelectedIdea] = useState(null)

  useEffect(() => {
    getMySkills().then(({ data }) => setMySkills(data.map(s => s.skillName))).catch(console.error)
    getMatchedIdeas().then(async ({ data }) => {
      setOpportunities(data)
      const checks = await Promise.all(data.map(op => checkApplication(op.ideaId).then(r => r.data.hasApplied ? op.ideaId : null).catch(() => null)))
      setApplied(checks.filter(Boolean))
    }).catch(console.error)
  }, [])

  const handleApply = async (id) => {
    if (applied.includes(id)) return
    try {
      await applyToIdea(id)
      setApplied([...applied, id])
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to apply')
    }
  }

  const handleAddSkills = async (e) => {
    e.preventDefault()
    const skills = skillInput.split(',').map(s => s.trim()).filter(Boolean)
    if (!skills.length) return
    setSkillLoading(true)
    try {
      if (skillModalMode === 'edit') {
        await editSkills(skills)
        setMySkills(skills)
      } else {
        await addSkills(skills)
        setMySkills([...new Set([...mySkills, ...skills])])
      }
      setSkillInput('')
      setShowSkillModal(false)
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save skills')
    } finally {
      setSkillLoading(false)
    }
  }

  const handleCvUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setCvLoading(true)
    try {
      await uploadCV(file)
      setCvName(file.name)
      setCvUploaded(true)
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to upload CV')
    } finally {
      setCvLoading(false)
    }
  }

  return (
    <div className="dashboard-root">
      <Navbar role="SkilledPerson" />

      <div className="dashboard-layout">
        {/* Left Sidebar */}
        <aside className="sidebar-left">
          <div className="profile-card">
            <div className="profile-avatar">👤</div>
            <div className="profile-name">Skilled Person</div>
            <div className="profile-role">🛠 Skilled Person</div>
            <div className="profile-stats">
              <div className="stat"><span>{applied.length}</span><small>Applied</small></div>
              <div className="stat"><span>{opportunities.length}</span><small>Matches</small></div>
            </div>
          </div>

          {/* CV Upload */}
          <div className="sidebar-card">
            <div className="sidebar-card-title">📄 Your CV</div>
            {cvUploaded ? (
              <div className="cv-uploaded">
                <span>✅ {cvName}</span>
                <label className="cv-reupload">
                  {cvLoading ? 'Uploading...' : 'Replace CV'}
                  <input type="file" accept=".pdf,.doc,.docx" onChange={handleCvUpload} hidden disabled={cvLoading} />
                </label>
              </div>
            ) : (
              <label className="cv-upload-btn">
                {cvLoading ? '⏳ Uploading...' : '📤 Upload CV'}
                <input type="file" accept=".pdf,.doc,.docx" onChange={handleCvUpload} hidden disabled={cvLoading} />
              </label>
            )}
            <p className="cv-hint">PDF or Word, max 5MB</p>
          </div>

          {/* My Skills */}
          <div className="sidebar-card">
            <div className="sidebar-card-title">🛠 My Skills</div>
            <div className="my-skills">
              {mySkills.map(s => <span key={s} className="skill-tag">{s}</span>)}
            </div>
            <button className="btn-outline" style={{ marginTop: '12px', width: '100%' }} onClick={() => { setSkillModalMode('add'); setSkillInput(''); setShowSkillModal(true) }}>+ Add Skills</button>
            <button className="btn-outline" style={{ marginTop: '6px', width: '100%' }} onClick={() => { setSkillModalMode('edit'); setSkillInput(mySkills.join(', ')); setShowSkillModal(true) }}>✏️ Edit Skills</button>
          </div>
        </aside>

        {/* Main Feed */}
        <main className="feed">
          <div className="feed-section-title">🎯 Ideas Matching Your Skills</div>

          {opportunities.map(op => (
            <div key={op.ideaId} className="idea-card">
              <div className="idea-card-header">
                <div>
                  <h3 className="idea-title">{op.title}</h3>
                  <span className="idea-date">Status: {op.status}</span>
                </div>
                <span className="match-badge" style={{ background: op.matchPercentage >= 50 ? '#dcfce7' : '#fef9c3', color: op.matchPercentage >= 50 ? '#057642' : '#92400e' }}>
                  {op.matchPercentage}% match
                </span>
              </div>
              <p className="idea-desc">{op.description}</p>
              <div className="idea-skills">
                {op.requiredSkills.map(s => (
                  <span key={s} className={`skill-tag${op.matchedSkills.includes(s) ? ' skill-match' : ''}`}>{s}</span>
                ))}
              </div>
              <div className="idea-footer">
                <span className="idea-applicants">
                  {op.matchedSkills.length} of {op.requiredSkills.length} skills matched
                </span>
                <div className="idea-actions">
                  <button className="btn-outline" onClick={() => setSelectedIdea(op)}>View Details</button>
                  {applied.includes(op.ideaId)
                    ? <button className="btn-applied" disabled>✓ Applied</button>
                    : <button className="btn-primary" onClick={() => handleApply(op.ideaId)}>Apply Now</button>
                  }
                </div>
              </div>
            </div>
          ))}
        </main>

        {/* Right Sidebar */}
        <aside className="sidebar-right">
          <div className="sidebar-card">
            <div className="sidebar-card-title">🔍 Explore More</div>
            <ul className="tips-list">
              <li>Browse all open ideas</li>
              <li>Filter by skill or category</li>
              <li>Save ideas for later</li>
              <li>Set skill alerts</li>
            </ul>
          </div>
          <div className="sidebar-card">
            <div className="sidebar-card-title">📈 Your Activity</div>
            <div className="activity-item">✅ {applied.length} idea{applied.length !== 1 ? 's' : ''} applied</div>
            <div className="activity-item">👁 {opportunities.length} matches found</div>
            <div className="activity-item">💬 1 unread message</div>
          </div>
        </aside>
      </div>

      {showSkillModal && (
        <div className="modal-overlay" onClick={() => setShowSkillModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{skillModalMode === 'edit' ? 'Edit Skills' : 'Add Skills'}</h3>
              <button className="modal-close" onClick={() => setShowSkillModal(false)}>✕</button>
            </div>
            <form onSubmit={handleAddSkills} className="modal-form">
              <div className="form-group">
                <label>Skills <small>(comma separated)</small></label>
                <input
                  type="text"
                  placeholder="e.g. React, Node.js, Python"
                  value={skillInput}
                  onChange={e => setSkillInput(e.target.value)}
                  required
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-outline" onClick={() => setShowSkillModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={skillLoading}>{skillLoading ? 'Saving...' : skillModalMode === 'edit' ? 'Update Skills' : 'Add Skills'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedIdea && (
        <div className="modal-overlay" onClick={() => setSelectedIdea(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{selectedIdea.title}</h3>
              <button className="modal-close" onClick={() => setSelectedIdea(null)}>✕</button>
            </div>
            <div className="modal-form">
              <div className="form-group">
                <label>Description</label>
                <p style={{ margin: 0 }}>{selectedIdea.description}</p>
              </div>
              <div className="form-group">
                <label>Status</label>
                <p style={{ margin: 0 }}>{selectedIdea.status}</p>
              </div>
              <div className="form-group">
                <label>Required Skills</label>
                <div className="idea-skills" style={{ marginTop: '6px' }}>
                  {selectedIdea.requiredSkills.map(s => (
                    <span key={s} className={`skill-tag${selectedIdea.matchedSkills.includes(s) ? ' skill-match' : ''}`}>{s}</span>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label>Match</label>
                <p style={{ margin: 0 }}>{selectedIdea.matchedSkills.length} of {selectedIdea.requiredSkills.length} skills matched ({selectedIdea.matchPercentage}%)</p>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-outline" onClick={() => setSelectedIdea(null)}>Close</button>
              {applied.includes(selectedIdea.ideaId)
                ? <button className="btn-applied" disabled>✓ Applied</button>
                : <button className="btn-primary" onClick={() => { handleApply(selectedIdea.ideaId); setSelectedIdea(null) }}>Apply Now</button>
              }
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
