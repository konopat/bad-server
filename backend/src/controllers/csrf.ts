import { NextFunction, Request, Response } from 'express'

/**
 * Контроллер для получения CSRF токена
 * GET /csrf-token
 */
export const getCSRFToken = (req: Request, res: Response, next: NextFunction) => {
    try {
        // Проверяем, что функция csrfToken доступна
        if (typeof req.csrfToken === 'function') {
            const token = req.csrfToken()
            
            res.json({
                success: true,
                csrfToken: token,
                message: 'CSRF токен успешно сгенерирован',
            })
        } else {
            // CSRF не инициализирован, возвращаем заглушку
            res.json({
                success: false,
                csrfToken: null,
                message: 'CSRF защита не активна',
            })
        }
    } catch (error) {
        next(error)
    }
}
