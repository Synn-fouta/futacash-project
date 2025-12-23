import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

// Palette FutaCash conforme au prompt
export const colors = {
  primary: {
    blue: '#0044CC',    // Bleu roi
    gold: '#F5B700',    // Doré
    lightGray: '#F7F8FA', // Gris clair
    darkGray: '#111827',  // Noir
  },
  status: {
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
  },
  background: {
    light: '#FFFFFF',
    dark: '#1F2937',
    card: '#F9FAFB',
  },
  text: {
    primary: '#111827',
    secondary: '#6B7280',
    tertiary: '#9CA3AF',
    inverted: '#FFFFFF',
  }
} as const;

// Typographie
export const typography = {
  fonts: {
    primary: "'Inter', sans-serif",
    secondary: "'Poppins', sans-serif",
  },
  sizes: {
    xs: '0.75rem',    // 12px
    sm: '0.875rem',   // 14px
    base: '1rem',     // 16px
    lg: '1.125rem',   // 18px
    xl: '1.25rem',    // 20px
    '2xl': '1.5rem',  // 24px
    '3xl': '1.875rem', // 30px
    '4xl': '2.25rem',  // 36px
  },
  weights: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  }
} as const;

// Espacements
export const spacing = {
  0: '0',
  1: '0.25rem',   // 4px
  2: '0.5rem',    // 8px
  3: '0.75rem',   // 12px
  4: '1rem',      // 16px
  5: '1.25rem',   // 20px
  6: '1.5rem',    // 24px
  8: '2rem',      // 32px
  10: '2.5rem',   // 40px
  12: '3rem',     // 48px
  16: '4rem',     // 64px
  20: '5rem',     // 80px
} as const;

// Ombres
export const shadows = {
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  base: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
  md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
  '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',
  inner: 'inset 0 2px 4px 0 rgb(0 0 0 / 0.05)',
} as const;

// Bordures
export const borders = {
  radius: {
    none: '0',
    sm: '0.125rem',   // 2px
    base: '0.25rem',  // 4px
    md: '0.375rem',   // 6px
    lg: '0.5rem',     // 8px
    xl: '0.75rem',    // 12px
    '2xl': '1rem',    // 16px
    full: '9999px',
  },
  widths: {
    thin: '1px',
    medium: '2px',
    thick: '3px',
  }
} as const;

// Animations
export const animations = {
  durations: {
    fast: '150ms',
    normal: '300ms',
    slow: '500ms',
  },
  easings: {
    default: 'cubic-bezier(0.4, 0, 0.2, 1)',
    linear: 'linear',
    in: 'cubic-bezier(0.4, 0, 1, 1)',
    out: 'cubic-bezier(0, 0, 0.2, 1)',
    'in-out': 'cubic-bezier(0.4, 0, 0.2, 1)',
  },
  keyframes: {
    fadeIn: {
      '0%': { opacity: '0' },
      '100%': { opacity: '1' },
    },
    fadeOut: {
      '0%': { opacity: '1' },
      '100%': { opacity: '0' },
    },
    slideIn: {
      '0%': { transform: 'translateY(-10px)', opacity: '0' },
      '100%': { transform: 'translateY(0)', opacity: '1' },
    },
    slideOut: {
      '0%': { transform: 'translateY(0)', opacity: '1' },
      '100%': { transform: 'translateY(-10px)', opacity: '0' },
    },
  }
} as const;

// Classes utilitaires
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Hook pour le thème (dark/light mode)
export function useTheme() {
  const isDarkMode = false; // À implémenter avec next-themes
  
  const theme = {
    colors: isDarkMode ? {
      ...colors,
      background: {
        light: '#1F2937',
        dark: '#111827',
        card: '#374151',
      },
      text: {
        primary: '#FFFFFF',
        secondary: '#D1D5DB',
        tertiary: '#9CA3AF',
        inverted: '#111827',
      }
    } : colors,
    
    mode: isDarkMode ? 'dark' : 'light',
  };
  
  return theme;
}

// Styles globaux
export const globalStyles = `
  /* Import des polices */
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@400;500;600;700&display=swap');
  
  :root {
    /* Couleurs primaires */
    --color-primary-blue: ${colors.primary.blue};
    --color-primary-gold: ${colors.primary.gold};
    --color-primary-light-gray: ${colors.primary.lightGray};
    --color-primary-dark-gray: ${colors.primary.darkGray};
    
    /* Couleurs de statut */
    --color-success: ${colors.status.success};
    --color-warning: ${colors.status.warning};
    --color-error: ${colors.status.error};
    --color-info: ${colors.status.info};
    
    /* Typographie */
    --font-primary: ${typography.fonts.primary};
    --font-secondary: ${typography.fonts.secondary};
    
    /* Espacements */
    --spacing-1: ${spacing[1]};
    --spacing-2: ${spacing[2]};
    --spacing-3: ${spacing[3]};
    --spacing-4: ${spacing[4]};
    --spacing-6: ${spacing[6]};
    --spacing-8: ${spacing[8]};
    
    /* Bordures */
    --radius-sm: ${borders.radius.sm};
    --radius-base: ${borders.radius.base};
    --radius-md: ${borders.radius.md};
    --radius-lg: ${borders.radius.lg};
  }
  
  /* Styles de base */
  body {
    font-family: var(--font-primary);
    background-color: var(--color-primary-light-gray);
    color: var(--color-primary-dark-gray);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }
  
  /* Focus visible pour accessibilité */
  *:focus-visible {
    outline: 2px solid var(--color-primary-blue);
    outline-offset: 2px;
  }
  
  /* Scrollbar stylée */
  ::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }
  
  ::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: var(--radius-base);
  }
  
  ::-webkit-scrollbar-thumb {
    background: #c1c1c1;
    border-radius: var(--radius-base);
  }
  
  ::-webkit-scrollbar-thumb:hover {
    background: #a1a1a1;
  }
  
  /* Animations globales */
  .fade-in {
    animation: fadeIn 0.3s var(--easing-default);
  }
  
  .slide-in {
    animation: slideIn 0.3s var(--easing-default);
  }
  
  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  
  @keyframes slideIn {
    from { transform: translateY(-10px); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
  }
`;