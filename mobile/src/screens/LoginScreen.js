import React, { useState } from 'react';
import {
    View,
    TextInput,
    Text,
    StyleSheet,
} from 'react-native';
import { useAuthStore } from '../services/storeService';
import { useFormStore } from '../stores/formStore';
import { ValidationSchemas, validateForm } from '../utils/validation';
import KeyboardScreen from '../components/KeyboardScreen';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '../theme/tokens';
import AppButton from '../components/ui/AppButton';

export function LoginScreen({ navigation }) {
    const [email, setEmail] = useState('superadmin@example.com');
    const [password, setPassword] = useState('Admin@123');
    const [loading, setLoading] = useState(false);
    const [serverError, setServerError] = useState('');
    const { setFieldValue, getFormData, getFormErrors, getForm, removeForm } = useFormStore();
    const { login } = useAuthStore();

    React.useEffect(() => {
        return () => {
            removeForm('loginForm');
        };
    }, []);

    const handleLogin = async () => {
        setServerError('');
        setLoading(true);


        try {
            const formData = { email: email.trim().toLowerCase(), password };
            const { isValid, errors: validationErrors } = validateForm(formData, ValidationSchemas.login);

            if (!isValid) {
                Object.entries(validationErrors).forEach(([field, message]) => {
                    setFieldValue('loginForm', field, { email, password }[field], message);
                });
                setLoading(false);
                return;
            }

            await login(email.trim().toLowerCase(), password);
            // Navigation will be handled by auth state change
        } catch (err) {
            const message =
                err.response?.data?.message ||
                (err.request
                    ? 'Cannot reach server. Check backend is running and API URL is correct.'
                    : 'Login failed');
            setServerError(message);
        } finally {
            setLoading(false);
        }
    };

    const formErrors = getFormErrors('loginForm');
    const emailError = formErrors?.email;
    const passwordError = formErrors?.password;

    return (
        <KeyboardScreen
            style={styles.container}
            keyboardVerticalOffset={80}
            contentContainerStyle={styles.scrollContent}
        >
            <Text style={styles.title}>Field Sales Tracker</Text>

            <TextInput
                style={styles.input}
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                editable={!loading}
                keyboardType="email-address"
                autoCorrect={false}
                autoComplete="off"
                textContentType="none"
                importantForAutofill="no"
            />

            {emailError ? <Text style={styles.error}>{emailError}</Text> : null}

            <TextInput
                style={styles.input}
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                editable={!loading}
                autoCorrect={false}
                autoComplete="off"
                textContentType="none"
                importantForAutofill="no"
            />

            {passwordError ? <Text style={styles.error}>{passwordError}</Text> : null}

            {serverError ? <Text style={styles.error}>{serverError}</Text> : null}

            <AppButton
                title="Login"
                onPress={handleLogin}
                loading={loading}
                style={styles.button}
                textStyle={styles.buttonText}
            />
        </KeyboardScreen>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    scrollContent: {
        flexGrow: 1,
        padding: SPACING.xl,
        justifyContent: 'center',
    },
    title: {
        ...TYPOGRAPHY.display,
        marginBottom: 40,
        textAlign: 'center',
        color: COLORS.textPrimary,
    },
    input: {
        backgroundColor: COLORS.card,
        padding: 15,
        marginBottom: 15,
        borderRadius: RADIUS.sm,
        borderWidth: 1,
        borderColor: COLORS.border,
        color: COLORS.textPrimary,
    },
    button: {
        backgroundColor: COLORS.primary,
        padding: 15,
        borderRadius: RADIUS.sm,
        alignItems: 'center',
    },
    buttonText: {
        ...TYPOGRAPHY.button,
        color: COLORS.card,
    },
    error: {
        color: COLORS.errorText,
        marginBottom: 15,
        textAlign: 'center',
    },
});

export default LoginScreen;
