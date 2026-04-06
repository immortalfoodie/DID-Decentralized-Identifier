import { useRef, useState } from 'react';
import { Animated } from 'react-native';

type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export function useToast(): {
  visible: boolean;
  message: string;
  variant: ToastVariant;
  offset: Animated.Value;
  show: (message: string, variant?: ToastVariant) => void;
  hide: () => void;
} {
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [variant, setVariant] = useState<ToastVariant>('info');
  const offset = useRef(new Animated.Value(-80)).current;

  const hide = (): void => {
    Animated.spring(offset, {
      toValue: -80,
      useNativeDriver: true
    }).start(() => setVisible(false));
  };

  const show = (nextMessage: string, nextVariant: ToastVariant = 'info'): void => {
    setMessage(nextMessage);
    setVariant(nextVariant);
    setVisible(true);

    Animated.spring(offset, {
      toValue: 0,
      useNativeDriver: true
    }).start();

    setTimeout(() => hide(), 3000);
  };

  return {
    visible,
    message,
    variant,
    offset,
    show,
    hide
  };
}
