import { NextFunction, Request, Response } from 'express'
import { doubleCsrf } from 'csrf-csrf'
import BadRequestError from '../errors/bad-request-error'

// Настройка CSRF защиты с использованием csrf-csrf
const {
    doubleCsrfProtection,
    validateRequest,
    generateCsrfToken
} = doubleCsrf({
    // Используем секретный ключ для генерации токенов
    getSecret: () => process.env.CSRF_SECRET || 'your-secret-key',
    // Идентификатор сессии (используем IP адрес как fallback)
    getSessionIdentifier: (req: Request) => req.ip || 'default',
    // Название cookie для CSRF токена
    cookieName: 'csrf-token',
    // Настройки cookie
    cookieOptions: {
        secure: process.env.NODE_ENV === 'production', // HTTPS только в продакшене
        httpOnly: true, // Защита от XSS
        sameSite: 'strict', // Защита от CSRF через SameSite
        maxAge: 3600000, // 1 час
    },
    // Функция для получения CSRF токена из запроса
    getCsrfTokenFromRequest: (req: Request) => 
        req.get('X-CSRF-Token') || 
        req.get('x-csrf-token') || 
        req.body.csrfToken || 
        req.query.csrfToken,
    // Игнорируем CSRF для безопасных методов
    ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
})

/**
 * Middleware для генерации CSRF токена
 * Добавляет токен в ответ для использования на фронтенде
 */
export const generateCSRFToken = (req: Request, res: Response, next: NextFunction) => {
    try {
        // Генерируем CSRF токен используя csrf-csrf
        const token = generateCsrfToken(req, res)
        
        // Добавляем токен в заголовки ответа
        res.setHeader('X-CSRF-Token', token)
        
        // Также добавляем в locals для использования в шаблонах
        res.locals.csrfToken = token
        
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
export const validateCSRFToken = (req: Request, _res: Response, next: NextFunction) => {
    try {
        // Проверяем CSRF токен
        const isValid = validateRequest(req)
        if (!isValid) {
            return next(new BadRequestError('Недействительный CSRF токен. Обновите страницу и попробуйте снова.'))
        }
        next()
    } catch (error) {
        return next(new BadRequestError('Ошибка проверки CSRF токена'))
    }
}

/**
 * Базовый CSRF middleware для инициализации
 * Должен быть подключен до маршрутов
 */
export const initCSRF = doubleCsrfProtection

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

export default doubleCsrfProtection
