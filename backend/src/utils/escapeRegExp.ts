export default function escapeRegExp(string: string): string {
    if (typeof string !== 'string') {
        return ''
    }
    // Экранируем все специальные символы регулярных выражений
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
