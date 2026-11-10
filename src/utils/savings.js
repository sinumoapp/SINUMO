export const formatSavings = value => value === null ? 'Aún sin datos' : new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(value)
