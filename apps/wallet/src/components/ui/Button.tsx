import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  type GestureResponderEvent,
  type ViewStyle
} from 'react-native';

import { useTheme } from '../../theme/useTheme';

type ButtonProps = {
  variant: 'primary' | 'purple' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  label: string;
  onPress: (event: GestureResponderEvent) => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
};

export function Button({
  variant,
  size = 'md',
  label,
  onPress,
  loading = false,
  disabled = false,
  icon
}: ButtonProps): JSX.Element {
  const { colors, styles: themeStyles } = useTheme();
  const translate = useRef(new Animated.Value(0)).current;
  const [dots, setDots] = useState('');

  useEffect(() => {
    if (!loading) {
      setDots('');
      return;
    }

    const timer = setInterval(() => {
      setDots((previous) => (previous.length >= 3 ? '' : `${previous}.`));
    }, 250);

    return () => clearInterval(timer);
  }, [loading]);

  const sizeStyle: ViewStyle =
    size === 'lg'
      ? { paddingVertical: 16, paddingHorizontal: 18 }
      : size === 'sm'
        ? { paddingVertical: 8, paddingHorizontal: 12 }
        : { paddingVertical: 12, paddingHorizontal: 16 };

  const variantStyle =
    variant === 'primary'
      ? themeStyles.buttonPrimary
      : variant === 'purple'
        ? themeStyles.buttonPurple
        : variant === 'danger'
          ? themeStyles.buttonDanger
          : themeStyles.buttonGhost;

  return (
    <Pressable
      disabled={disabled || loading}
      onPress={onPress}
      onPressIn={() => {
        Animated.timing(translate, {
          toValue: 2,
          duration: 80,
          useNativeDriver: true
        }).start();
      }}
      onPressOut={() => {
        Animated.timing(translate, {
          toValue: 0,
          duration: 80,
          useNativeDriver: true
        }).start();
      }}
    >
      <Animated.View
        style={[
          styles.base,
          variantStyle,
          sizeStyle,
          {
            transform: [{ translateX: translate }, { translateY: translate }],
            opacity: disabled ? 0.5 : 1
          }
        ]}
      >
        {icon}
        <Text
          style={[
            styles.label,
            {
              color:
                variant === 'primary'
                  ? colors.textPrimary
                  : variant === 'ghost'
                    ? colors.textPrimary
                    : '#FFFFFF'
            }
          ]}
        >
          {loading ? `LOADING${dots}` : label.toUpperCase()}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8
  },
  label: {
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1
  }
});
