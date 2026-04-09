import React, { useCallback, useEffect, useState } from 'react';
import { View, TextInput, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '../../theme/tokens';

function AppInputComponent({
    label,
    placeholder,
    value,
    onChangeText,
    error,
    errorMessage,
    icon,
    iconPosition = 'left',
    keyboardType = 'default',
    multiline = false,
    numberOfLines = 1,
    editable = true,
    style,
}) {
    const [focused, setFocused] = useState(false);
    const [internalValue, setInternalValue] = useState(value ?? '');
    const handleFocus = useCallback(() => setFocused(true), []);
    const handleBlur = useCallback(() => setFocused(false), []);

    useEffect(() => {
        const safeValue = value ?? '';
        if (!focused && safeValue !== internalValue) {
            setInternalValue(safeValue);
        }
    }, [value, internalValue, focused]);

    const handleChangeText = useCallback(
        (text) => {
            setInternalValue(text);
            onChangeText?.(text);
        },
        [onChangeText]
    );

    return (
        <View style={[styles.container, style]}>
            {label && <Text style={styles.label}>{label}</Text>}

            <View
                style={[
                    styles.inputWrapper,
                    focused && styles.inputWrapperFocused,
                    error && styles.inputWrapperError,
                    !editable && styles.inputWrapperDisabled,
                ]}
            >
                {icon && iconPosition === 'left' && (
                    <View style={styles.iconLeft}>{icon}</View>
                )}

                <TextInput
                    style={[
                        styles.input,
                        icon && iconPosition === 'left' && styles.inputWithLeftIcon,
                        icon && iconPosition === 'right' && styles.inputWithRightIcon,
                        multiline && styles.inputMultiline,
                    ]}
                    placeholder={placeholder}
                    placeholderTextColor={COLORS.textMuted}
                    value={internalValue}
                    onChangeText={handleChangeText}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    keyboardType={keyboardType}
                    multiline={multiline}
                    numberOfLines={numberOfLines}
                    editable={editable}
                    autoCorrect={false}
                    autoComplete="off"
                    textContentType="none"
                    importantForAutofill="no"
                    blurOnSubmit={false}
                />

                {icon && iconPosition === 'right' && (
                    <View style={styles.iconRight}>{icon}</View>
                )}
            </View>

            {errorMessage && error && (
                <View style={styles.errorContainer}>
                    <Ionicons name="alert-circle" size={14} color={COLORS.danger} />
                    <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
            )}
        </View>
    );
}

const areEqual = (prevProps, nextProps) => {
    return (
        (prevProps.value ?? '') === (nextProps.value ?? '') &&
        prevProps.label === nextProps.label &&
        prevProps.placeholder === nextProps.placeholder &&
        prevProps.error === nextProps.error &&
        prevProps.errorMessage === nextProps.errorMessage &&
        prevProps.iconPosition === nextProps.iconPosition &&
        prevProps.keyboardType === nextProps.keyboardType &&
        prevProps.multiline === nextProps.multiline &&
        prevProps.numberOfLines === nextProps.numberOfLines &&
        prevProps.editable === nextProps.editable
    );
};

export const AppInput = React.memo(AppInputComponent, areEqual);

const styles = StyleSheet.create({
    container: {
        marginBottom: SPACING.md,
    },
    label: {
        ...TYPOGRAPHY.bodyStrong,
        color: COLORS.textPrimary,
        marginBottom: 8,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIUS.sm,
        backgroundColor: COLORS.card,
        paddingHorizontal: SPACING.md,
        height: 44,
    },
    inputWrapperFocused: {
        borderColor: COLORS.primary,
        backgroundColor: COLORS.card,
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    inputWrapperError: {
        borderColor: COLORS.danger,
        backgroundColor: '#FFF5F5',
    },
    inputWrapperDisabled: {
        backgroundColor: COLORS.mutedBg,
        opacity: 0.6,
    },
    input: {
        flex: 1,
        color: COLORS.textPrimary,
        ...TYPOGRAPHY.body,
        padding: 0,
    },
    inputWithLeftIcon: {
        marginLeft: 8,
    },
    inputWithRightIcon: {
        marginRight: 8,
    },
    inputMultiline: {
        height: 100,
        textAlignVertical: 'top',
        paddingVertical: SPACING.sm,
    },
    iconLeft: {
        marginRight: 4,
    },
    iconRight: {
        marginLeft: 4,
    },
    errorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 6,
        gap: 6,
    },
    errorText: {
        ...TYPOGRAPHY.caption,
        color: COLORS.danger,
    },
});

export default AppInput;
