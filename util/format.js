import dayjs from "dayjs";

export function formatDate(value, format = 'YYYY-MM-DD') {
    if (!value) return '-'
    return dayjs(value).format(format)
}

export function formatTime(value, format = 'YYYY-MM-DD HH:mm') {
    if (!value) return '-'
    let timeStr = dayjs(value).format(format)
    console.log(timeStr)
    return timeStr
}

export function formatDict(dict) {
    return function (row, column, value) {
        return dict[value] || value
    }
}
