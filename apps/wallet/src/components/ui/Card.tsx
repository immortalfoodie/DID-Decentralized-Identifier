import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../../theme/useTheme';

type CardProps = {
  children: React.ReactNode;
  pressable?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function Card({ children, pressable = false, onPress, style }: CardProps): JSX.Element {
  const { colors, styles: themeStyles } = useTheme();

  const content = (
    <View style={[styles.content, themeStyles.card, style]}>
      <View
        style={[
          styles.androidShadow,
          {
            borderColor: colors.shadow
          }
        ]}
      />
      {children}
    </View>
  );

  if (pressable) {
    return <Pressable onPress={onPress}>{content}</Pressable>;
  }

  return content;
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    position: 'relative'
  },
  androidShadow: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: -4,
    bottom: -4,
    borderWidth: 3,
    zIndex: -1
  }
});
