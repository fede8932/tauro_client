import { dateConverterWHour } from '../utils';

export const PRICE_FRESHNESS_LEGEND = [
  {
    level: 'fresh',
    label: '≤ 7 días',
    backgroundColor: '#e8f5e9',
    color: '#1b5e20',
    borderColor: '#a5d6a7',
  },
  {
    level: 'warning',
    label: '8–15 días',
    backgroundColor: '#fff8e1',
    color: '#8d6e00',
    borderColor: '#ffe082',
  },
  {
    level: 'stale',
    label: '16–30 días',
    backgroundColor: '#fff3e0',
    color: '#e65100',
    borderColor: '#ffcc80',
  },
  {
    level: 'expired',
    label: '> 30 días / Sin fecha',
    backgroundColor: '#ffebee',
    color: '#b71c1c',
    borderColor: '#ef9a9a',
  },
];

/**
 * Calcula el estado de vigencia del precio según la fecha de última actualización/revisión.
 * @param {string | Date | null | undefined} fechaActualizacionPrecio
 */
export function getPriceFreshness(fechaActualizacionPrecio) {
  if (!fechaActualizacionPrecio) {
    return {
      days: null,
      level: 'expired',
      label: 'Sin fecha',
      backgroundColor: '#ffebee',
      color: '#b71c1c',
      borderColor: '#ef9a9a',
      cellStyle: {
        backgroundColor: '#ffebee',
        color: '#b71c1c',
        fontWeight: 600,
      },
      tooltip: 'Sin fecha de actualización de precio',
    };
  }

  const parsed = new Date(fechaActualizacionPrecio);
  if (Number.isNaN(parsed.getTime())) {
    return {
      days: null,
      level: 'expired',
      label: 'Sin fecha',
      backgroundColor: '#ffebee',
      color: '#b71c1c',
      borderColor: '#ef9a9a',
      cellStyle: {
        backgroundColor: '#ffebee',
        color: '#b71c1c',
        fontWeight: 600,
      },
      tooltip: 'Sin fecha de actualización de precio',
    };
  }

  const diffMs = Date.now() - parsed.getTime();
  const days = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  const formattedDate = dateConverterWHour(parsed);
  const daysText = days === 0 ? 'hoy' : days === 1 ? 'hace 1 día' : `hace ${days} días`;
  const tooltip = `Precio actualizado ${daysText} (${formattedDate})`;

  if (days <= 7) {
    return {
      days,
      level: 'fresh',
      label: days === 0 ? 'Hoy' : `${days}d`,
      backgroundColor: '#e8f5e9',
      color: '#1b5e20',
      borderColor: '#a5d6a7',
      cellStyle: {
        backgroundColor: '#e8f5e9',
        color: '#1b5e20',
        fontWeight: 600,
      },
      tooltip,
    };
  }

  if (days <= 15) {
    return {
      days,
      level: 'warning',
      label: `${days}d`,
      backgroundColor: '#fff8e1',
      color: '#8d6e00',
      borderColor: '#ffe082',
      cellStyle: {
        backgroundColor: '#fff8e1',
        color: '#8d6e00',
        fontWeight: 600,
      },
      tooltip,
    };
  }

  if (days <= 30) {
    return {
      days,
      level: 'stale',
      label: `${days}d`,
      backgroundColor: '#fff3e0',
      color: '#e65100',
      borderColor: '#ffcc80',
      cellStyle: {
        backgroundColor: '#fff3e0',
        color: '#e65100',
        fontWeight: 600,
      },
      tooltip,
    };
  }

  return {
    days,
    level: 'expired',
    label: `${days}d`,
    backgroundColor: '#ffebee',
    color: '#b71c1c',
    borderColor: '#ef9a9a',
    cellStyle: {
      backgroundColor: '#ffebee',
      color: '#b71c1c',
      fontWeight: 600,
    },
    tooltip,
  };
}
