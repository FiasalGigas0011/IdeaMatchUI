import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const notifications = [
  { id: 1, text: 'Ali expressed interest in your idea "EcoTrack"', time: '2m ago', unread: true },
  { id: 2, text: 'Your idea "FoodBridge" got 5 new views', time: '1h ago', unread: true },
  { id: 3, text: 'Sara matched with your project', time: '3h ago', unread: false },
]

export default function Navbar({ role }) {
  const navigate = useNavigate()
  const [notifOpen, setNotifOpen] = useState(false)

  const handleLogout = () => {
    localStorage.clear()
    navigate('/login')
  }

  const toggleNotif = () => setNotifOpen(p => !p)

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <div className="navbar-logo">💡 IdeaMatch</div>

        <div className="navbar-actions">
          <div className="nav-icon-wrap">
            <button className="nav-icon-btn" onClick={toggleNotif}>
              🔔
              <span className="nav-label">Notifications</span>
              {notifications.some(n => n.unread) && <span className="badge">{notifications.filter(n => n.unread).length}</span>}
            </button>
            {notifOpen && (
              <div className="dropdown-panel">
                <div className="dropdown-header">Notifications</div>
                {notifications.map(n => (
                  <div key={n.id} className={`dropdown-item${n.unread ? ' unread' : ''}`}>
                    <p>{n.text}</p>
                    <span className="dropdown-time">{n.time}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button className="nav-icon-btn" onClick={() => navigate('/chat')}>
            💬
            <span className="nav-label">Messages</span>
          </button>

          <span className="nav-role-badge">{role === 'IdeaOwner' ? '💡 Idea Owner' : '🛠 Skilled Person'}</span>
          <button className="btn-logout" onClick={handleLogout}>Logout</button>
        </div>
      </div>
    </nav>
  )
}
