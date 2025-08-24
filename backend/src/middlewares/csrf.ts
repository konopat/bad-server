import { NextFunction, Request, Response } from 'express'
import csrf from 'csurf'
import BadRequestError from '../errors/bad-request-error'

// Настройка CSRF защиты с использованием cookies
const csrfProtection = csrf({
    // Используем cookie для хранения CSRF токена
    cookie: {
        secure: process.env.NODE_ENV === 'production', // HTTPS только в продакшене
        httpOnly: true, // Защита от XSS
        sameSite: 'strict', // Защита от CSRF через SameSite
        maxAge: 3600000, // 1 час
    },
    // Функция для получения CSRF токена из запроса
    value: (req: Request) => 
        req.get('X-CSRF-Token') || 
        req.get('x-csrf-token') || 
        req.body.csrfToken || 
        req.query.csrfToken,
    // Игнорируем CSRF для безопасных методов
    ignoreMethods: ['GET', 'HEAD', 'OPTIONS'],
})

/**
 * Middleware для генерации CSRF токена
 * Добавляет токен в ответ для использования на фронтенде
 */
export const generateCSRFToken = (req: Request, res: Response, next: NextFunction) => {
    try {
        // Проверяем, что CSRF токен доступен
        if (typeof req.csrfToken === 'function') {
            // Генерируем CSRF токен
            const token = req.csrfToken()
            
            // Добавляем токен в заголовки ответа
            res.setHeader('X-CSRF-Token', token)
            
            // Также добавляем в locals для использования в шаблонах
            res.locals.csrfToken = token
        }
        
        next()
    } catch (error) {
        // Не блокируем запрос из-за проблем с CSRF токеном на GET запросах
        next()
    }
}

/**
 * Middleware для проверки CSRF токена
 * Применяется к критически важным операциям
 */
export const validateCSRFToken = (req: Request, res: Response, next: NextFunction) => {
    csrfProtection(req, res, (err) => {
        if (err) {
            // Более информативная ошибка для CSRF
            if (err.code === 'EBADCSRFTOKEN') {
                return next(new BadRequestError('Недействительный CSRF токен. Обновите страницу и попробуйте снова.'))
            }
            return next(new BadRequestError('Ошибка проверки CSRF токена'))
        }
        next()
    })
}

/**
 * Базовый CSRF middleware для инициализации
 * Должен быть подключен до маршрутов
 */
export const initCSRF = csrfProtection

/**
 * Middleware для критически важных операций
 * Комбинирует проверку CSRF токена с дополнительными проверками
 */
export const protectCriticalAction = (req: Request, res: Response, next: NextFunction) => {
    // Проверяем, что запрос идет от аутентифицированного пользователя
    if (!res.locals.user) {
        return next(new BadRequestError('Требуется аутентификация'))
    }
    
    // Дополнительная проверка для административных действий
    const isAdminAction = req.path.includes('/product') || 
                         req.path.includes('/customers') ||
                         (req.path.includes('/order') && (req.method === 'PATCH' || req.method === 'DELETE'))
    
    if (isAdminAction && !res.locals.user.roles?.includes('admin')) {
        return next(new BadRequestError('Недостаточно прав доступа'))
    }
    
    // Проверяем CSRF токен
    validateCSRFToken(req, res, next)
}

export default csrfProtection
