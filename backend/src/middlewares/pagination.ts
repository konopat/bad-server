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
    // Проверяем ВСЕ query параметры на NoSQL инъекции
    Object.entries(req.query).forEach(([key, value]) => {
        // Пропускаем стандартные параметры пагинации
        if (['page', 'limit'].includes(key)) {
            return
        }
        
        // Проверяем, что значение не является объектом (может содержать MongoDB операторы)
        if (value && typeof value === 'object') {
            return next(new BadRequestError(`Параметр ${key} содержит недопустимое значение`))
        }
        
        // Проверяем строковые значения на опасные символы
        // НО разрешаем search параметр - он будет экранирован в контроллере
        if (value && typeof value === 'string' && key !== 'search') {
            const dangerousPatterns = /[<>:"|?*$]/
            if (dangerousPatterns.test(value)) {
                return next(new BadRequestError(`Параметр ${key} содержит недопустимые символы`))
            }
        }
        
        // Проверяем, что ключ не начинается с $ (MongoDB операторы)
        if (key.startsWith('$')) {
            return next(new BadRequestError(`Параметр ${key} недопустим`))
        }
    })
    
    // Специальная валидация для sortField и sortOrder
    const { sortField, sortOrder } = req.query
    
    if (sortField && typeof sortField === 'string') {
        const allowedFields = ['createdAt', 'totalAmount', 'orderNumber', 'status', 'title', 'category']
        if (!allowedFields.includes(sortField)) {
            return next(new BadRequestError('Недопустимое поле для сортировки'))
        }
    }
    
    if (sortOrder && typeof sortOrder === 'string') {
        if (!['asc', 'desc'].includes(sortOrder.toLowerCase())) {
            return next(new BadRequestError('Порядок сортировки должен быть "asc" или "desc"'))
        }
    }
    
    next()
}
