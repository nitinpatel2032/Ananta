export const COLORS = {
    primary: '#007AFF',
    danger: '#FF3B30',
    success: '#34C759',
    warning: '#FF9500',
    background: '#f5f5f5',
    card: '#ffffff',
    textPrimary: '#111111',
    textSecondary: '#666666',
    textMuted: '#999999',
    border: '#e5e7eb',
    divider: '#eeeeee',
    errorBg: '#FFE5E5',
    errorText: '#FF3B30',
    successBg: '#DFF7E3',
    mutedBg: '#EFEFEF',
};

export const SPACING = {
    xs: 6,
    sm: 10,
    md: 14,
    lg: 16,
    xl: 20,
};

export const RADIUS = {
    sm: 8,
    md: 10,
    lg: 12,
    pill: 999,
};

export const TYPOGRAPHY = {
    display: {
        fontSize: 28,
        fontWeight: '700',
    },
    title: {
        fontSize: 22,
        fontWeight: '700',
    },
    screenTitle: {
        fontSize: 18,
        fontWeight: '700',
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
    },
    body: {
        fontSize: 14,
        fontWeight: '500',
    },
    bodyStrong: {
        fontSize: 14,
        fontWeight: '600',
    },
    caption: {
        fontSize: 12,
        fontWeight: '500',
    },
    captionStrong: {
        fontSize: 12,
        fontWeight: '600',
    },
    button: {
        fontSize: 16,
        fontWeight: '600',
    },
    metric: {
        fontSize: 22,
        fontWeight: '700',
    },
    icon: {
        fontSize: 42,
        fontWeight: '700',
    },
    fab: {
        fontSize: 30,
        fontWeight: '700',
    },
};

export const SHADOWS = {
    subtle: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 4,
        elevation: 4,
    },
    medium: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 8,
    },
    elevated: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
        elevation: 12,
    },
};

// Legacy shadow for backward compatibility
export const SHADOW = SHADOWS.subtle;
