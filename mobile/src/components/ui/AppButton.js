import React, { useState } from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, View } from 'react-native';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY, SHADOWS } from '../../theme/tokens';

const VARIANTS = {
    primary: { backgroundColor: COLORS.primary, borderColor: COLORS.primary, textColor: COLORS.card },
    secondary: { backgroundColor: COLORS.card, borderColor: COLORS.primary, textColor: COLORS.primary },
    success: { backgroundColor: COLORS.success, borderColor: COLORS.success, textColor: COLORS.card },
    danger: { backgroundColor: COLORS.danger, borderColor: COLORS.danger, textColor: COLORS.card },
};

export function AppButton({
    title,
    onPress,
    icon,
    loading = false,
    disabled = false,
    variant = 'primary',
    style,
    textStyle,
    isFab = false,
}) {
    const [pressed, setPressed] = useState(false);
    const current = VARIANTS[variant] || VARIANTS.primary;
    const inactive = loading || disabled;

    const handlePressIn = () => {
        if (!inactive) setPressed(true);
    };

    const handlePressOut = () => {
        setPressed(false);
    };

    const shadowStyle = isFab ? SHADOWS.medium : variant === 'secondary' ? {} : SHADOWS.subtle;

    return (
        <TouchableOpacity
            style={[
                styles.button,
                {
                    backgroundColor: current.backgroundColor,
                    borderColor: current.borderColor,
                },
                isFab && styles.fab,
                variant === 'secondary' && styles.secondary,
                inactive && styles.disabled,
                pressed && !isFab && styles.pressed,
                pressed && isFab && styles.fabPressed,
                shadowStyle,
                style,
            ]}
            onPress={onPress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={inactive}
            activeOpacity={0.8}
        >
            {loading ? (
                <ActivityIndicator color={current.textColor} />
            ) : (
                <>
                    {icon || null}
                    <Text style={[styles.text, icon && styles.textWithIcon, { color: current.textColor }, textStyle]}>{title}</Text>
                </>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    button: {
        borderWidth: 1,
        borderRadius: RADIUS.sm,
        paddingVertical: SPACING.md,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
    },
    secondary: {
        borderWidth: 2,
    },
    fab: {
        position: 'absolute',
        bottom: 20,
        right: 20,
        width: 60,
        height: 60,
        borderRadius: RADIUS.pill,
        borderWidth: 0,
        paddingVertical: 0,
    },
    text: {
        ...TYPOGRAPHY.button,
    },
    textWithIcon: {
        marginLeft: 6,
    },
    disabled: {
        opacity: 0.5,
    },
    pressed: {
        transform: [{ scale: 0.98 }],
    },
    fabPressed: {
        transform: [{ scale: 0.95 }],
    },
});

export default AppButton;
