import path from 'path'

/**
 * Утилиты для безопасной работы с файловыми путями
 * Защита от Path Traversal атак
 */

/**
 * Проверяет, является ли путь безопасным (не содержит path traversal)
 */
export function isSafePath(userPath: string): boolean {
    if (!userPath || typeof userPath !== 'string') {
        return false
    }

    // Проверяем на наличие опасных символов и паттернов
    const dangerousPatterns = [
        '../',         // Классический path traversal
        '..\\',        // Windows path traversal
        '..',          // Любые попытки подняться в директории
        '~/',          // Домашняя директория
        '\\',          // Windows разделители
        '\0',          // null byte
        '%2e%2e',      // URL-encoded ..
        '%2f',         // URL-encoded /
        '%5c',         // URL-encoded \
    ]

    const lowercasePath = userPath.toLowerCase()
    
    const hasDangerousPattern = dangerousPatterns.some(pattern => 
        lowercasePath.includes(pattern.toLowerCase())
    )
    
    if (hasDangerousPattern) {
        return false
    }

    // Проверяем, что путь не начинается с /
    if (userPath.startsWith('/')) {
        return false
    }

    return true
}

/**
 * Санитизирует путь, удаляя опасные символы
 */
export function sanitizePath(userPath: string): string {
    if (!isSafePath(userPath)) {
        return ''
    }

    // Нормализуем путь
    const normalizedPath = path.normalize(userPath)
    
    // Проверяем, что после нормализации путь не поднимается выше
    if (normalizedPath.includes('..')) {
        return ''
    }

    return normalizedPath
}

/**
 * Безопасное объединение путей с проверкой
 */
export function safePath(basePath: string, userPath: string): string | null {
    const sanitizedUserPath = sanitizePath(userPath)
    
    if (!sanitizedUserPath) {
        return null
    }

    const fullPath = path.join(basePath, sanitizedUserPath)
    const resolvedBasePath = path.resolve(basePath)
    const resolvedFullPath = path.resolve(fullPath)

    // Проверяем, что итоговый путь находится внутри базовой директории
    if (!resolvedFullPath.startsWith(resolvedBasePath)) {
        return null
    }

    return fullPath
}

/**
 * Проверяет имя файла на безопасность
 */
export function isSafeFileName(fileName: string): boolean {
    if (!fileName || typeof fileName !== 'string') {
        return false
    }

    // Проверяем длину
    if (fileName.length > 255) {
        return false
    }

    // Опасные символы в именах файлов
    const dangerousChars = /[<>:"|?*]/
    // Проверяем контрольные символы через код символа
    const hasControlChars = Array.from(fileName).some(char => {
        const code = char.charCodeAt(0)
        return code >= 0 && code <= 31
    })
    
    if (dangerousChars.test(fileName) || hasControlChars) {
        return false
    }

    // Зарезервированные имена в Windows
    const reservedNames = ['CON', 'PRN', 'AUX', 'NUL', 'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', 'COM9', 'LPT1', 'LPT2', 'LPT3', 'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9']
    const baseName = path.basename(fileName, path.extname(fileName)).toUpperCase()
    
    if (reservedNames.includes(baseName)) {
        return false
    }

    // Проверяем расширение файла
    const allowedExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp']
    const ext = path.extname(fileName).toLowerCase()
    
    if (!allowedExtensions.includes(ext)) {
        return false
    }

    return true
}

/**
 * Создает безопасное имя файла
 */
export function createSafeFileName(originalName: string, prefix: string = ''): string {
    if (!isSafeFileName(originalName)) {
        // Если имя небезопасно, генерируем новое
        const ext = path.extname(originalName).toLowerCase()
        const timestamp = Date.now()
        const random = Math.random().toString(36).substring(2, 8)
        return `${prefix}${timestamp}_${random}${ext}`
    }

    // Если имя безопасно, используем его с возможным префиксом
    return prefix + originalName
}
