import React, { useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Animated,
    Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNotificationStore } from '../../stores/notificationStore';
import { COLORS, SPACING, TYPOGRAPHY, SHADOWS } from '../../theme/tokens';

const SCREEN_HEIGHT = Dimensions.get('window').height;

/**
 * NotificationBanner - Displays notification alerts at the top of the screen
 * Renders multiple notifications stacked vertically
 */
export function NotificationBanner() {
    const notifications = useNotificationStore((state) => state.notifications);
    const removeNotification = useNotificationStore((state) => state.removeNotification);

    const getNotificationStyle = (type) => {
        const typeStyles = {
            success: {
                backgroundColor: COLORS.success,
                icon: 'checkmark-circle',
            },
            error: {
                backgroundColor: COLORS.errorText,
                icon: 'alert-circle',
            },
            warning: {
                backgroundColor: COLORS.warning,
                icon: 'warning',
            },
            info: {
                backgroundColor: COLORS.primary,
                icon: 'information-circle',
            },
        };
        return typeStyles[type] || typeStyles.info;
    };

    return (
        <View style={styles.container} pointerEvents="box-none">
            {notifications.map((notification, index) => (
                <NotificationItem
                    key={notification.id}
                    notification={notification}
                    style={getNotificationStyle(notification.type)}
                    onRemove={() => removeNotification(notification.id)}
                    index={index}
                />
            ))}
        </View>
    );
}

/**
 * Single notification item with animation
 */
function NotificationItem({ notification, style, onRemove, index }) {
    const slideAnim = React.useRef(new Animated.Value(-100)).current;

    useEffect(() => {
        Animated.timing(slideAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
        }).start();

        const timer = setTimeout(() => {
            Animated.timing(slideAnim, {
                toValue: -100,
                duration: 300,
                useNativeDriver: true,
            }).start(() => {
                onRemove();
            });
        }, notification.duration || 4000);

        return () => clearTimeout(timer);
    }, []);

    const containerStyle = {
        transform: [{ translateY: slideAnim }],
        marginTop: index > 0 ? SPACING.sm : 0,
    };

    return (
        <Animated.View
            style={[styles.notificationContainer, containerStyle, { marginHorizontal: SPACING.md }]}
        >
            <View
                style={[
                    styles.notification,
                    {
                        backgroundColor: style.backgroundColor,
                    },
                ]}
            >
                <Ionicons
                    name={style.icon}
                    size={24}
                    color={COLORS.card}
                    style={styles.icon}
                />

                <View style={styles.content}>
                    {notification.title && (
                        <Text style={styles.title} numberOfLines={1}>
                            {notification.title}
                        </Text>
                    )}
                    {notification.message && (
                        <Text style={styles.message} numberOfLines={2}>
                            {notification.message}
                        </Text>
                    )}
                </View>

                <TouchableOpacity
                    onPress={onRemove}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <Ionicons name="close" size={18} color={COLORS.card} />
                </TouchableOpacity>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 9999,
        paddingTop: SPACING.md,
    },
    notificationContainer: {
        marginHorizontal: SPACING.md,
        marginBottom: SPACING.sm,
    },
    notification: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: SPACING.md,
        borderRadius: 12,
        ...SHADOWS.medium,
    },
    icon: {
        marginRight: SPACING.md,
        minWidth: 24,
    },
    content: {
        flex: 1,
    },
    title: {
        fontSize: TYPOGRAPHY.caption.fontSize,
        fontWeight: '600',
        color: COLORS.card,
        marginBottom: SPACING.xs,
    },
    message: {
        fontSize: TYPOGRAPHY.caption.fontSize,
        color: COLORS.card,
        opacity: 0.95,
    },
    closeButton: {
        padding: SPACING.sm,
    },
});

export default NotificationBanner;
