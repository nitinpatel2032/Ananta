import React, { forwardRef } from 'react';
import { View, ScrollView } from 'react-native';

const KeyboardScreen = forwardRef(function KeyboardScreen(
    {
        children,
        style,
        contentContainerStyle,
        keyboardVerticalOffset = 90,
        keyboardShouldPersistTaps = 'always',
        useScroll = false,
    },
    scrollRef
) {
    if (!useScroll) {
        return <View style={style}>{children}</View>;
    }

    const scrollContentStyle = contentContainerStyle || undefined;

    return (
        <View
            style={style}
        >
            <ScrollView
                ref={scrollRef}
                contentContainerStyle={scrollContentStyle}
                keyboardShouldPersistTaps={keyboardShouldPersistTaps}
                keyboardDismissMode="none"
                nestedScrollEnabled
            >
                {children}
            </ScrollView>
        </View>
    );
});

export default KeyboardScreen;
