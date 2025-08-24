/**
 * Утилиты для безопасной работы с регулярными выражениями
 * Защита от ReDoS (Regular Expression Denial of Service) атак
 */

/**
 * Максимальное время выполнения регулярного выражения (мс)
 */
const MAX_REGEX_TIME = 100

/**
 * Максимальная длина строки для обработки регулярными выражениями
 */
const MAX_STRING_LENGTH = 1000

/**
 * Безопасное выполнение регулярного выражения с таймаутом
 */
export function safeRegexTest(regex: RegExp, input: string): boolean {
    // Проверяем длину входной строки
    if (input.length > MAX_STRING_LENGTH) {
        return false
    }

    const start = Date.now()
    
    try {
        const result = regex.test(input)
        const executionTime = Date.now() - start
        
        // Если выполнение заняло слишком много времени, считаем это подозрительным
        if (executionTime > MAX_REGEX_TIME) {
            console.warn(`ReDoS warning: regex took ${executionTime}ms to execute`)
            return false
        }
        
        return result
    } catch (error) {
        console.error('Regex execution error:', error)
        return false
    }
}

/**
 * Безопасное выполнение регулярного выражения с извлечением совпадений
 */
export function safeRegexMatch(regex: RegExp, input: string): RegExpMatchArray | null {
    // Проверяем длину входной строки
    if (input.length > MAX_STRING_LENGTH) {
        return null
    }

    const start = Date.now()
    
    try {
        const result = input.match(regex)
        const executionTime = Date.now() - start
        
        // Если выполнение заняло слишком много времени, считаем это подозрительным
        if (executionTime > MAX_REGEX_TIME) {
            console.warn(`ReDoS warning: regex took ${executionTime}ms to execute`)
            return null
        }
        
        return result
    } catch (error) {
        console.error('Regex execution error:', error)
        return null
    }
}

/**
 * Проверка строки на соответствие шаблону телефона (безопасная версия)
 */
export function isValidPhone(phone: string): boolean {
    // Дополнительная проверка длины
    if (!phone || phone.length > 20 || phone.length < 3) {
        return false
    }
    
    // Проверяем, что строка содержит только допустимые символы
    const basicCheck = /^[+\d\s\-()]+$/.test(phone)
    if (!basicCheck) {
        return false
    }
    
    // Проверяем общий формат (более строгая версия)
    return safeRegexTest(/^(\+\d{1,4})?[\s\-()0-9]{1,20}$/, phone)
}

/**
 * Безопасное создание RegExp для поиска с автоматическим экранированием
 */
export function createSafeSearchRegex(searchTerm: string, flags: string = 'i'): RegExp {
    // Экранируем все специальные символы
    const escaped = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    
    // Ограничиваем длину поискового запроса
    if (escaped.length > 100) {
        throw new Error('Search term too long')
    }
    
    return new RegExp(escaped, flags)
}
