import { NextFunction, Request, Response } from 'express'

/**
 * Контроллер для получения CSRF токена
 * GET /csrf-token
 */
export const getCSRFToken = (req: Request, res: Response, next: NextFunction) => {
    try {
        const token = req.csrfToken()
        
        res.json({
            success: true,
            csrfToken: token,
            message: 'CSRF токен успешно сгенерирован',
        })
    } catch (error) {
        next(error)
    }
}
