import axios from 'axios'

const API = axios.create({ baseURL: '/api' })

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export const createIdea = (data) => API.post('/Ideas/create', data)
export const getMyIdeas = () => API.get('/Ideas/my-ideas')
export const updateIdea = (data) => API.put('/Ideas/update', data)
export const uploadCV = (file) => {
  const formData = new FormData()
  formData.append('file', file)
  return API.post('/SkillOwner/upload-cv', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
}
export const addSkills = (skills) => API.post('/SkillOwner/add-skills', { skills })
export const getMySkills = () => API.get('/SkillOwner/my-skills')
export const editSkills = (skills) => API.put('/SkillOwner/edit-skills', { skills })
export const getMatchedIdeas = () => API.get('/SkillOwner/matched-ideas')
export const applyToIdea = (ideaId) => API.post(`/SkillOwner/apply/${ideaId}`)
export const checkApplication = (ideaId) => API.get(`/SkillOwner/check-application/${ideaId}`)
export const getApplicants = (ideaId) => API.get(`/Ideas/applicants/${ideaId}`)
export const createChatGroup = (data) => API.post('/Chat/create-group', data)
export const editChatGroup = (data) => API.put('/Chat/edit-group', data)
export const sendMessage = (data) => API.post('/Chat/send-message', data)
export const getMessages = (chatGroupId) => API.get(`/Chat/messages/${chatGroupId}`)
export const getMyChats = () => API.get('/Chat/my-chats')
export const createMeeting = (data) => API.post('/Chat/create-meeting', data)
export const getMeetings = (chatGroupId) => API.get(`/Chat/meetings/${chatGroupId}`)
