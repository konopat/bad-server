import rateLimit from 'express-rate-limit'

/**
 * Общий rate limiter для всех запросов
 * Защищает от массовых атак
 */
export const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 минут
    max: 1000, // максимум 1000 запросов с IP за 15 минут
    message: {
        error: 'Слишком много запросов с вашего IP, попробуйте позже',
        retryAfter: '15 минут'
    },
    standardHeaders: true, // Возвращает rate limit информацию в заголовках
    legacyHeaders: false, // Отключает `X-RateLimit-*` заголовки
})

/**
 * Строгий rate limiter для авторизации
 * Защищает от bruteforce атак
 */
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 минут
    max: 5, // максимум 5 попыток авторизации за 15 минут
    message: {
        error: 'Слишком много попыток входа, попробуйте позже',
        retryAfter: '15 минут'
    },
    skipSuccessfulRequests: true, // Не считаем успешные запросы
    standardHeaders: true,
    legacyHeaders: false,
})

/**
 * Rate limiter для API запросов
 * Более мягкие ограничения для обычных операций
 */
export const apiLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 минута
    max: 30, // максимум 30 запросов за минуту (уменьшено для тестирования)
    message: {
        error: 'Слишком много API запросов, попробуйте позже',
        retryAfter: '1 минута'
    },
    standardHeaders: true,
    legacyHeaders: false,
})

/**
 * Очень строгий rate limiter для операций загрузки файлов
 */
export const uploadLimiter = rateLimit({
    windowMs: 5 * 60 * 1000, // 5 минут
    max: 10, // максимум 10 загрузок за 5 минут
    message: {
        error: 'Слишком много загрузок файлов, попробуйте позже',
        retryAfter: '5 минут'
    },
    standardHeaders: true,
    legacyHeaders: false,
})

/**
 * Rate limiter для административных операций
 */
export const adminLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 минута
    max: 50, // максимум 50 административных операций за минуту
    message: {
        error: 'Слишком много административных операций, попробуйте позже',
        retryAfter: '1 минута'
    },
    standardHeaders: true,
    legacyHeaders: false,
})
