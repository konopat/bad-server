import sanitizeHtml from 'sanitize-html'

// Конфигурация для строгой санитизации (удаляет все HTML теги)
const strictOptions = {
    allowedTags: [],
    allowedAttributes: {},
    disallowedTagsMode: 'discard' as const,
}

// Конфигурация для базовой санитизации (разрешает только безопасные теги)
const basicOptions = {
    allowedTags: ['b', 'i', 'em', 'strong', 'br', 'p'],
    allowedAttributes: {},
    disallowedTagsMode: 'discard' as const,
}

/**
 * Строгая санитизация - удаляет все HTML теги
 * Используется для критических полей: name, email, phone, titles
 */
export function sanitizeStrict(input: string): string {
    if (typeof input !== 'string') return ''
    return sanitizeHtml(input, strictOptions).trim()
}

/**
 * Базовая санитизация - разрешает безопасные HTML теги
 * Используется для полей с возможным форматированием: description, comment
 */
export function sanitizeBasic(input: string): string {
    if (typeof input !== 'string') return ''
    return sanitizeHtml(input, basicOptions).trim()
}

// Санитизирует объект, применяя соответствующую функцию к каждому полю

export function sanitizeObject<T extends Record<string, any>>(
    obj: T,
    fieldConfig: Record<keyof T, 'strict' | 'basic' | 'skip'>
): T {
    const sanitized = { ...obj }
    
    Object.keys(obj).forEach((key) => {
        const config = fieldConfig[key as keyof T]
        const value = obj[key]
        
        if (config === 'skip' || typeof value !== 'string') {
            return
        }
        
        if (config === 'strict') {
            (sanitized as any)[key] = sanitizeStrict(value)
        } else if (config === 'basic') {
            (sanitized as any)[key] = sanitizeBasic(value)
        }
    })
    
    return sanitized
}
