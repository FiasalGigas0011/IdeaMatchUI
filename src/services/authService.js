import axios from 'axios'

const API = axios.create({
  baseURL: '/api/AuthController',
})

export const registerUser = (data) => API.post('/register', data)
export const loginUser = (data) => API.post('/login', data)
