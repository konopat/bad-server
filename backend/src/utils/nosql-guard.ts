/**
 * Утилиты для защиты от NoSQL инъекций
 */

/**
 * Проверяет, является ли значение безопасным для MongoDB запроса
 * Блокирует объекты, которые могут содержать операторы MongoDB
 */
export function isSafeValue(value: any): boolean {
    // Разрешаем только примитивные типы
    return (
        value === null ||
        value === undefined ||
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean' ||
        value instanceof Date
    )
}

/**
 * Санитизирует значение, удаляя потенциально опасные объекты
 */
export function sanitizeValue(value: any): any {
    if (!isSafeValue(value)) {
        // Если значение небезопасно, возвращаем undefined
        return undefined
    }
    return value
}

/**
 * Безопасное преобразование в Number с проверкой
 */
export function safeNumber(value: any): number | undefined {
    if (typeof value === 'number') {
        return Number.isNaN(value) ? undefined : value
    }
    
    if (typeof value === 'string') {
        const num = Number(value)
        return Number.isNaN(num) ? undefined : num
    }
    
    return undefined
}

/**
 * Безопасное преобразование в Date с проверкой
 */
export function safeDate(value: any): Date | undefined {
    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? undefined : value
    }
    
    if (typeof value === 'string' || typeof value === 'number') {
        const date = new Date(value)
        return Number.isNaN(date.getTime()) ? undefined : date
    }
    
    return undefined
}

/**
 * Санитизирует объект запроса, удаляя потенциально опасные поля
 */
export function sanitizeQuery(query: Record<string, any>): Record<string, any> {
    const sanitized: Record<string, any> = {}
    
    Object.entries(query).forEach(([key, value]) => {
        // Пропускаем ключи, которые начинаются с $ (MongoDB операторы)
        if (key.startsWith('$')) {
            return
        }
        
        // Санитизируем значение
        const safeValue = sanitizeValue(value)
        if (safeValue !== undefined) {
            sanitized[key] = safeValue
        }
    })
    
    return sanitized
}

/**
 * Создает безопасный фильтр для диапазона чисел
 */
export function createNumberRangeFilter(
    from: any, 
    to: any
): { $gte?: number; $lte?: number } | undefined {
    const fromNum = safeNumber(from)
    const toNum = safeNumber(to)
    
    if (fromNum === undefined && toNum === undefined) {
        return undefined
    }
    
    const filter: { $gte?: number; $lte?: number } = {}
    
    if (fromNum !== undefined) {
        filter.$gte = fromNum
    }
    
    if (toNum !== undefined) {
        filter.$lte = toNum
    }
    
    return filter
}

/**
 * Создает безопасный фильтр для диапазона дат
 */
export function createDateRangeFilter(
    from: any, 
    to: any
): { $gte?: Date; $lte?: Date } | undefined {
    const fromDate = safeDate(from)
    const toDate = safeDate(to)
    
    if (fromDate === undefined && toDate === undefined) {
        return undefined
    }
    
    const filter: { $gte?: Date; $lte?: Date } = {}
    
    if (fromDate !== undefined) {
        filter.$gte = fromDate
    }
    
    if (toDate !== undefined) {
        // Для даты "до" устанавливаем конец дня
        const endOfDay = new Date(toDate)
        endOfDay.setHours(23, 59, 59, 999)
        filter.$lte = endOfDay
    }
    
    return filter
}
