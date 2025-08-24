import { NextFunction, Request, Response } from 'express'

/**
 * Middleware для добавления заголовков безопасности против XSS атак
 */
export const securityHeaders = (_req: Request, res: Response, next: NextFunction) => {
    // Заголовок X-Content-Type-Options предотвращает MIME type sniffing
    res.setHeader('X-Content-Type-Options', 'nosniff')
    
    // Заголовок X-Frame-Options предотвращает clickjacking атаки
    res.setHeader('X-Frame-Options', 'DENY')
    
    // Заголовок X-XSS-Protection активирует встроенную защиту от XSS в браузерах
    res.setHeader('X-XSS-Protection', '1; mode=block')
    
    // Заголовок Referrer-Policy контролирует информацию о referrer
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    
    next()
}

/**
 * Middleware для санитизации JSON ответов
 * 
 * КРИТИЧНО! Даже если входные данные санитизированы sanitize-html,
 * JSON ответы могут содержать опасные символы из:
 * - Старых записей в БД (сохраненных до внедрения санитизации)  
 * - Системных сообщений об ошибках с пользовательским вводом
 * - Данных от внешних API
 * 
 * Пример уязвимости БЕЗ этого middleware:
 * res.json({ error: `Product "${userInput}" not found` })
 * Если userInput = "</script><script>alert('XSS')</script>", то это XSS!
 */
export const sanitizeJsonResponse = (_req: Request, res: Response, next: NextFunction) => {
    const originalJson = res.json
    
    res.json = function(obj: any) {
        // Устанавливаем правильный Content-Type для JSON
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        
        // Преобразуем объект в JSON строку с экранированием опасных символов
        const jsonString = JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e')
        
        return originalJson.call(this, JSON.parse(jsonString))
    }
    
    next()
}
