import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '../theme/tokens';
import AppButton from '../components/ui/AppButton';

export function PermissionDeniedScreen({ navigation }) {
    return (
        <View style={styles.container}>
            <Ionicons name="ban" size={54} color={COLORS.danger} style={styles.icon} />
            <Text style={styles.title}>Access Denied</Text>
            <Text style={styles.subtitle}>
                You don’t have permission to view this screen.
            </Text>

            <AppButton
                title="Go to Home"
                onPress={() => navigation.navigate('Dashboard')}
                style={styles.button}
                textStyle={styles.buttonText}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: COLORS.background,
        paddingHorizontal: 24,
    },
    icon: {
        ...TYPOGRAPHY.icon,
        marginBottom: 12,
    },
    title: {
        ...TYPOGRAPHY.title,
        color: COLORS.textPrimary,
        marginBottom: 8,
    },
    subtitle: {
        ...TYPOGRAPHY.body,
        color: COLORS.textSecondary,
        textAlign: 'center',
        marginBottom: SPACING.xl,
    },
    button: {
        backgroundColor: COLORS.primary,
        paddingVertical: 12,
        paddingHorizontal: 18,
        borderRadius: RADIUS.sm,
    },
    buttonText: {
        ...TYPOGRAPHY.button,
        color: COLORS.card,
    },
});

export default PermissionDeniedScreen;
