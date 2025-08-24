import { NextFunction, Request, Response } from 'express'
import BadRequestError from '../errors/bad-request-error'

/**
 * Middleware для валидации параметров пагинации
 * Защищает от чрезмерно больших запросов
 */
export function validatePagination(req: Request, _res: Response, next: NextFunction) {
    const { limit = 10, page = 1 } = req.query
    
    // Валидируем лимит
    const limitNum = Number(limit)
    if (Number.isNaN(limitNum) || limitNum < 1 || limitNum > 10) {
        return next(new BadRequestError('Лимит должен быть числом от 1 до 10'))
    }
    
    // Валидируем страницу
    const pageNum = Number(page)
    if (Number.isNaN(pageNum) || pageNum < 1) {
        return next(new BadRequestError('Номер страницы должен быть положительным числом'))
    }
    
    // Устанавливаем валидированные значения
    req.query.limit = limitNum.toString()
    req.query.page = pageNum.toString()
    
    next()
}

/**
 * Middleware для валидации параметров поиска
 * Защищает от NoSQL инъекций через агрегацию
 */
export function validateSearchParams(req: Request, _res: Response, next: NextFunction) {
    const { search, sortField, sortOrder } = req.query
    
    // Проверяем, что search не содержит опасных символов
    if (search && typeof search === 'string') {
        const dangerousPatterns = /[<>:"|?*$]/
        if (dangerousPatterns.test(search)) {
            return next(new BadRequestError('Поисковый запрос содержит недопустимые символы'))
        }
    }
    
    // Валидируем поле сортировки
    if (sortField && typeof sortField === 'string') {
        const allowedFields = ['createdAt', 'totalAmount', 'orderNumber', 'status', 'title', 'category']
        if (!allowedFields.includes(sortField)) {
            return next(new BadRequestError('Недопустимое поле для сортировки'))
        }
    }
    
    // Валидируем порядок сортировки
    if (sortOrder && typeof sortOrder === 'string') {
        if (!['asc', 'desc'].includes(sortOrder.toLowerCase())) {
            return next(new BadRequestError('Порядок сортировки должен быть "asc" или "desc"'))
        }
    }
    
    next()
}
