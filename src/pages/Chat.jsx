import { useState, useEffect, useRef } from 'react'
import Navbar from '../components/Navbar'
import { getMyChats, getMessages, sendMessage, editChatGroup, createMeeting, getMeetings } from '../services/ideaService'

export default function Chat() {
  const role = localStorage.getItem('role')
  const userId = parseInt(localStorage.getItem('userId'))
  const [chats, setChats] = useState([])
  const [activeChat, setActiveChat] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState({ groupName: '', addUserIds: '', removeUserIds: '' })
  const [editSaving, setEditSaving] = useState(false)
  const [meetings, setMeetings] = useState([])
  const [startingMeeting, setStartingMeeting] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    getMyChats().then(({ data }) => {
      setChats(data)
      if (data.length > 0) setActiveChat(data[0])
    }).catch(console.error)
  }, [])

  useEffect(() => {
    if (!activeChat) return
    getMessages(activeChat.chatGroupId).then(({ data }) => setMessages(data)).catch(console.error)
    getMeetings(activeChat.chatGroupId).then(({ data }) => setMeetings(data)).catch(console.error)
    const interval = setInterval(() => {
      getMessages(activeChat.chatGroupId).then(({ data }) => setMessages(data)).catch(console.error)
      getMeetings(activeChat.chatGroupId).then(({ data }) => setMeetings(data)).catch(console.error)
    }, 3000)
    return () => clearInterval(interval)
  }, [activeChat])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleStartMeeting = async () => {
    setStartingMeeting(true)
    try {
      const { data } = await createMeeting({ chatGroupId: activeChat.chatGroupId, title: activeChat.groupName })
      setMeetings(prev => [data, ...prev])
      window.open(data.meetingLink, '_blank')
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create meeting')
    } finally {
      setStartingMeeting(false)
    }
  }

  const openEditModal = () => {
    setEditForm({ groupName: activeChat.groupName, addUserIds: '', removeUserIds: '' })
    setShowEditModal(true)
  }

  const handleEditGroup = async (e) => {
    e.preventDefault()
    setEditSaving(true)
    try {
      const addUserIds = editForm.addUserIds.split(',').map(s => parseInt(s.trim())).filter(Boolean)
      const removeUserIds = editForm.removeUserIds.split(',').map(s => parseInt(s.trim())).filter(Boolean)
      await editChatGroup({ chatGroupId: activeChat.chatGroupId, groupName: editForm.groupName, addUserIds, removeUserIds })
      setChats(chats.map(c => c.chatGroupId === activeChat.chatGroupId ? { ...c, groupName: editForm.groupName } : c))
      setActiveChat(prev => ({ ...prev, groupName: editForm.groupName }))
      setShowEditModal(false)
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update group')
    } finally {
      setEditSaving(false)
    }
  }

  const handleSend = async (e) => {
    e.preventDefault()
    if (!text.trim() || !activeChat) return
    setSending(true)
    try {
      await sendMessage({ chatGroupId: activeChat.chatGroupId, messageText: text.trim() })
      const { data } = await getMessages(activeChat.chatGroupId)
      setMessages(data)
      setText('')
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send message')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="dashboard-root">
      <Navbar role={role} />
      <div className="chat-layout">
        <aside className="chat-sidebar">
          <div className="chat-sidebar-title">💬 My Chats</div>
          {chats.length === 0 && <p className="chat-empty">No chats yet.</p>}
          {chats.map(c => (
            <div
              key={c.chatGroupId}
              className={`chat-group-item${activeChat?.chatGroupId === c.chatGroupId ? ' active' : ''}`}
              onClick={() => setActiveChat(c)}
            >
              <div className="chat-group-name">{c.groupName}</div>
              <div className="chat-group-idea">Idea #{c.ideaId}</div>
            </div>
          ))}
        </aside>

        <main className="chat-window">
          {!activeChat ? (
            <div className="chat-placeholder">Select a chat to start messaging</div>
          ) : (
            <>
              <div className="chat-window-header">
                <span>{activeChat.groupName}</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {role === 'IdeaOwner' && (
                    <button className="btn-primary" style={{ padding: '4px 12px', fontSize: '12px' }} onClick={handleStartMeeting} disabled={startingMeeting}>
                      {startingMeeting ? 'Starting...' : '🎥 Start Meeting'}
                    </button>
                  )}
                  {role === 'IdeaOwner' && (
                    <button className="btn-outline" style={{ padding: '4px 12px', fontSize: '12px' }} onClick={openEditModal}>✏️ Edit Group</button>
                  )}
                </div>
              </div>
              {meetings.length > 0 && (
                <div className="meeting-banner">
                  🎥 <strong>{meetings[0].title}</strong> is live!
                  <a href={meetings[0].meetingLink} target="_blank" rel="noreferrer" className="btn-primary" style={{ padding: '4px 14px', fontSize: '12px', textDecoration: 'none', marginLeft: '12px' }}>Join Meeting</a>
                </div>
              )}
              <div className="chat-messages">
                {messages.length === 0 && <p className="chat-empty">No messages yet. Say hi! 👋</p>}
                {messages.map(m => {
                  const isMine = m.senderId === userId
                  return (
                    <div key={m.messageId} className={`chat-bubble-wrap${isMine ? ' mine' : ''}`}>
                      {!isMine && <div className="chat-sender-name">User {m.senderId}</div>}
                      <div className="chat-bubble">
                        {m.messageText}
                        <span className="chat-tick">{isMine ? '✓✓' : ''}</span>
                      </div>
                      <div className="chat-time">{new Date(m.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                    </div>
                  )
                })}
                <div ref={bottomRef} />
              </div>
              <form className="chat-input-bar" onSubmit={handleSend}>
                <input
                  type="text"
                  placeholder="Type a message..."
                  value={text}
                  onChange={e => setText(e.target.value)}
                  disabled={sending}
                />
                <button type="submit" className="btn-primary" disabled={sending || !text.trim()}>Send</button>
              </form>
            </>
          )}
        </main>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Group</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <form onSubmit={handleEditGroup} className="modal-form">
              <div className="form-group">
                <label>Group Name</label>
                <input type="text" value={editForm.groupName} onChange={e => setEditForm({ ...editForm, groupName: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Add User IDs <small>(comma separated)</small></label>
                <input type="text" placeholder="e.g. 5, 6" value={editForm.addUserIds} onChange={e => setEditForm({ ...editForm, addUserIds: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Remove User IDs <small>(comma separated)</small></label>
                <input type="text" placeholder="e.g. 4" value={editForm.removeUserIds} onChange={e => setEditForm({ ...editForm, removeUserIds: e.target.value })} />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-outline" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={editSaving}>{editSaving ? 'Saving...' : 'Update Group'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
