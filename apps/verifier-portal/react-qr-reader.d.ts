declare module 'react-qr-reader' {
  import type { ComponentType } from 'react';

  export type QrReaderResult = {
    getText: () => string;
  };

  export type QrReaderProps = {
    constraints?: MediaTrackConstraints;
    scanDelay?: number;
    className?: string;
    onResult?: (result: QrReaderResult | null, error: Error | null) => void;
  };

  export const QrReader: ComponentType<QrReaderProps>;
}
