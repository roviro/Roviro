export interface StatusThemeStyle {
  bg: string;
  text: string;
  border: string;
  dot: string;
  rawColor: string;
}

/**
 * Converte hex (#RRGGBB) para rgba com opacidade customizada
 */
export function hexToRgba(hex: string | any, opacity: number): string {
  if (!hex || typeof hex !== 'string') {
    return `rgba(100, 116, 139, ${opacity})`;
  }
  let c = hex.replace('#', '').trim();
  if (c.length === 3) {
    c = c.split('').map(x => x + x).join('');
  }
  const num = parseInt(c, 16);
  if (isNaN(num)) return `rgba(100, 116, 139, ${opacity})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

/**
 * Paleta de Badges Sutis corporativos conforme Design System Martin Brower
 * Fundo de 10% a 15% de opacidade e texto com contraste nítido, sem cansaço visual.
 */
const STATUS_PALETTE: Record<string, { dark: StatusThemeStyle; light: StatusThemeStyle }> = {
  ROTA: {
    dark: {
      bg: 'rgba(34, 197, 94, 0.14)',
      text: '#4ade80',
      border: 'rgba(74, 222, 128, 0.25)',
      dot: '#22c55e',
      rawColor: '#22c55e'
    },
    light: {
      bg: 'rgba(34, 197, 94, 0.12)',
      text: '#15803d',
      border: 'rgba(21, 128, 61, 0.20)',
      dot: '#16a34a',
      rawColor: '#16a34a'
    }
  },
  COLETA: {
    dark: {
      bg: 'rgba(16, 185, 129, 0.14)',
      text: '#34d399',
      border: 'rgba(52, 211, 153, 0.25)',
      dot: '#10b981',
      rawColor: '#10b981'
    },
    light: {
      bg: 'rgba(16, 185, 129, 0.12)',
      text: '#047857',
      border: 'rgba(4, 120, 87, 0.20)',
      dot: '#059669',
      rawColor: '#059669'
    }
  },
  TRANSFERÊNCIA: {
    dark: {
      bg: 'rgba(6, 182, 212, 0.14)',
      text: '#22d3ee',
      border: 'rgba(34, 211, 238, 0.25)',
      dot: '#06b6d4',
      rawColor: '#06b6d4'
    },
    light: {
      bg: 'rgba(6, 182, 212, 0.12)',
      text: '#0e7490',
      border: 'rgba(14, 116, 144, 0.20)',
      dot: '#0891b2',
      rawColor: '#0891b2'
    }
  },
  TRANSFERENCIA: {
    dark: {
      bg: 'rgba(6, 182, 212, 0.14)',
      text: '#22d3ee',
      border: 'rgba(34, 211, 238, 0.25)',
      dot: '#06b6d4',
      rawColor: '#06b6d4'
    },
    light: {
      bg: 'rgba(6, 182, 212, 0.12)',
      text: '#0e7490',
      border: 'rgba(14, 116, 144, 0.20)',
      dot: '#0891b2',
      rawColor: '#0891b2'
    }
  },
  ENTREGA: {
    dark: {
      bg: 'rgba(20, 184, 166, 0.14)',
      text: '#2dd4bf',
      border: 'rgba(45, 212, 191, 0.25)',
      dot: '#14b8a6',
      rawColor: '#14b8a6'
    },
    light: {
      bg: 'rgba(20, 184, 166, 0.12)',
      text: '#0f766e',
      border: 'rgba(15, 118, 110, 0.20)',
      dot: '#0d9488',
      rawColor: '#0d9488'
    }
  },
  FOLGA: {
    dark: {
      bg: 'rgba(148, 163, 184, 0.12)',
      text: '#cbd5e1',
      border: 'rgba(203, 213, 225, 0.18)',
      dot: '#94a3b8',
      rawColor: '#64748b'
    },
    light: {
      bg: 'rgba(100, 116, 139, 0.10)',
      text: '#475569',
      border: 'rgba(71, 85, 105, 0.18)',
      dot: '#64748b',
      rawColor: '#475569'
    }
  },
  PLANTÃO: {
    dark: {
      bg: 'rgba(59, 130, 246, 0.14)',
      text: '#60a5fa',
      border: 'rgba(96, 165, 250, 0.25)',
      dot: '#3b82f6',
      rawColor: '#3b82f6'
    },
    light: {
      bg: 'rgba(59, 130, 246, 0.12)',
      text: '#1d4ed8',
      border: 'rgba(29, 78, 216, 0.20)',
      dot: '#2563eb',
      rawColor: '#2563eb'
    }
  },
  PLANTAO: {
    dark: {
      bg: 'rgba(59, 130, 246, 0.14)',
      text: '#60a5fa',
      border: 'rgba(96, 165, 250, 0.25)',
      dot: '#3b82f6',
      rawColor: '#3b82f6'
    },
    light: {
      bg: 'rgba(59, 130, 246, 0.12)',
      text: '#1d4ed8',
      border: 'rgba(29, 78, 216, 0.20)',
      dot: '#2563eb',
      rawColor: '#2563eb'
    }
  },
  FÉRIAS: {
    dark: {
      bg: 'rgba(245, 158, 11, 0.14)',
      text: '#fbbf24',
      border: 'rgba(251, 191, 36, 0.25)',
      dot: '#f59e0b',
      rawColor: '#f59e0b'
    },
    light: {
      bg: 'rgba(245, 158, 11, 0.12)',
      text: '#b45309',
      border: 'rgba(180, 83, 9, 0.20)',
      dot: '#d97706',
      rawColor: '#d97706'
    }
  },
  FERIAS: {
    dark: {
      bg: 'rgba(245, 158, 11, 0.14)',
      text: '#fbbf24',
      border: 'rgba(251, 191, 36, 0.25)',
      dot: '#f59e0b',
      rawColor: '#f59e0b'
    },
    light: {
      bg: 'rgba(245, 158, 11, 0.12)',
      text: '#b45309',
      border: 'rgba(180, 83, 9, 0.20)',
      dot: '#d97706',
      rawColor: '#d97706'
    }
  },
  RETORNO: {
    dark: {
      bg: 'rgba(168, 85, 247, 0.14)',
      text: '#c084fc',
      border: 'rgba(192, 132, 252, 0.25)',
      dot: '#a855f7',
      rawColor: '#a855f7'
    },
    light: {
      bg: 'rgba(168, 85, 247, 0.12)',
      text: '#7e22ce',
      border: 'rgba(126, 34, 206, 0.20)',
      dot: '#9333ea',
      rawColor: '#9333ea'
    }
  },
  INSS: {
    dark: {
      bg: 'rgba(239, 68, 68, 0.14)',
      text: '#f87171',
      border: 'rgba(248, 113, 113, 0.25)',
      dot: '#ef4444',
      rawColor: '#ef4444'
    },
    light: {
      bg: 'rgba(239, 68, 68, 0.12)',
      text: '#b91c1c',
      border: 'rgba(185, 28, 28, 0.20)',
      dot: '#dc2626',
      rawColor: '#dc2626'
    }
  },
  TREINAMENTO: {
    dark: {
      bg: 'rgba(16, 185, 129, 0.14)',
      text: '#6ee7b7',
      border: 'rgba(110, 231, 183, 0.25)',
      dot: '#10b981',
      rawColor: '#10b981'
    },
    light: {
      bg: 'rgba(16, 185, 129, 0.12)',
      text: '#065f46',
      border: 'rgba(6, 95, 70, 0.20)',
      dot: '#059669',
      rawColor: '#059669'
    }
  },
  INSPEÇÃO: {
    dark: {
      bg: 'rgba(217, 70, 239, 0.14)',
      text: '#e879f9',
      border: 'rgba(232, 121, 249, 0.25)',
      dot: '#d946ef',
      rawColor: '#d946ef'
    },
    light: {
      bg: 'rgba(217, 70, 239, 0.12)',
      text: '#a21caf',
      border: 'rgba(162, 28, 175, 0.20)',
      dot: '#c026d3',
      rawColor: '#c026d3'
    }
  },
  INSPECAO: {
    dark: {
      bg: 'rgba(217, 70, 239, 0.14)',
      text: '#e879f9',
      border: 'rgba(232, 121, 249, 0.25)',
      dot: '#d946ef',
      rawColor: '#d946ef'
    },
    light: {
      bg: 'rgba(217, 70, 239, 0.12)',
      text: '#a21caf',
      border: 'rgba(162, 28, 175, 0.20)',
      dot: '#c026d3',
      rawColor: '#c026d3'
    }
  },
  OFICINA: {
    dark: {
      bg: 'rgba(139, 92, 246, 0.14)',
      text: '#a78bfa',
      border: 'rgba(167, 139, 250, 0.25)',
      dot: '#8b5cf6',
      rawColor: '#8b5cf6'
    },
    light: {
      bg: 'rgba(139, 92, 246, 0.12)',
      text: '#6d28d9',
      border: 'rgba(109, 40, 217, 0.20)',
      dot: '#7c3aed',
      rawColor: '#7c3aed'
    }
  },
  PERNOITE: {
    dark: {
      bg: 'rgba(99, 102, 241, 0.14)',
      text: '#818cf8',
      border: 'rgba(129, 140, 248, 0.25)',
      dot: '#6366f1',
      rawColor: '#6366f1'
    },
    light: {
      bg: 'rgba(99, 102, 241, 0.12)',
      text: '#4338ca',
      border: 'rgba(67, 56, 202, 0.20)',
      dot: '#4f46e5',
      rawColor: '#4f46e5'
    }
  },
  EXAME: {
    dark: {
      bg: 'rgba(244, 63, 94, 0.14)',
      text: '#fb7185',
      border: 'rgba(251, 113, 133, 0.25)',
      dot: '#f43f5e',
      rawColor: '#f43f5e'
    },
    light: {
      bg: 'rgba(244, 63, 94, 0.12)',
      text: '#be123c',
      border: 'rgba(190, 18, 60, 0.20)',
      dot: '#e11d48',
      rawColor: '#e11d48'
    }
  }
};

/**
 * Retorna os estilos do badge sutil com 10-15% de opacidade e cores calibradas.
 */
export function getStatusBadgeTheme(
  statusKey: string, 
  theme: 'dark' | 'light', 
  fallbackBgOrConfig?: string | { bg?: string; text?: string }, 
  fallbackText?: string
): StatusThemeStyle {
  const normKey = (statusKey || '').trim().toUpperCase();
  const found = STATUS_PALETTE[normKey];
  if (found) {
    return theme === 'light' ? found.light : found.dark;
  }

  // Fallback inteligente para status personalizados
  let baseColor = '#475569';
  let textColor = fallbackText;

  if (typeof fallbackBgOrConfig === 'string') {
    baseColor = fallbackBgOrConfig;
  } else if (fallbackBgOrConfig && typeof fallbackBgOrConfig === 'object') {
    if (fallbackBgOrConfig.bg) baseColor = fallbackBgOrConfig.bg;
    if (!textColor && fallbackBgOrConfig.text) textColor = fallbackBgOrConfig.text;
  }

  if (theme === 'light') {
    return {
      bg: hexToRgba(baseColor, 0.12),
      text: textColor || '#1e293b',
      border: hexToRgba(baseColor, 0.22),
      dot: baseColor,
      rawColor: baseColor
    };
  } else {
    return {
      bg: hexToRgba(baseColor, 0.15),
      text: textColor || '#e2e8f0',
      border: hexToRgba(baseColor, 0.28),
      dot: baseColor,
      rawColor: baseColor
    };
  }
}
