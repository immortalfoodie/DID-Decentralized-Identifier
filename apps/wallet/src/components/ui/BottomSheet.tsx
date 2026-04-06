import { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle
} from 'react-native';

import { useTheme } from '../../theme/useTheme';

type BottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function BottomSheet({ visible, onClose, children, style }: BottomSheetProps): JSX.Element {
  const { colors } = useTheme();
  const translate = useRef(new Animated.Value(400)).current;

  useEffect(() => {
    Animated.spring(translate, {
      toValue: visible ? 0 : 400,
      useNativeDriver: true,
      damping: 18,
      stiffness: 160
    }).start();
  }, [translate, visible]);

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Animated.View
          style={[
            styles.container,
            {
              transform: [{ translateY: translate }],
              backgroundColor: colors.bgCard,
              borderColor: colors.border,
              shadowColor: colors.shadow
            },
            style
          ]}
        >
          <View style={styles.handle} />
          {children}
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end'
  },
  container: {
    borderWidth: 4,
    shadowOffset: { width: 8, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 0,
    padding: 16,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0
  },
  handle: {
    alignSelf: 'center',
    width: 64,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#8E8E8E',
    marginBottom: 12
  }
});
