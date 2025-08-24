import { Router } from 'express'
import {
    getCurrentUser,
    getCurrentUserRoles,
    login,
    logout,
    refreshAccessToken,
    register,
    updateCurrentUser,
} from '../controllers/auth'
import auth from '../middlewares/auth'
import { validateCSRFToken } from '../middlewares/csrf'
import { authLimiter } from '../middlewares/rate-limit'

const authRouter = Router()

authRouter.get('/user', auth, getCurrentUser)
authRouter.patch('/me', auth, validateCSRFToken, updateCurrentUser)
authRouter.get('/user/roles', auth, getCurrentUserRoles)
// Временно отключаем CSRF для базовой авторизации пока фронтенд не обновлен
// Добавляем строгий rate limiting для авторизации
authRouter.post('/login', authLimiter, login)
authRouter.get('/token', authLimiter, refreshAccessToken)
authRouter.get('/logout', logout)
authRouter.post('/register', authLimiter, register)

export default authRouter
