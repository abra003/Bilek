import * as Haptics from 'expo-haptics';
import React, {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import { ErrorModalOverlay } from '../components/ErrorModal';
import { parseAppError, type AppErrorInfo } from '../utils/error';

interface ErrorContextValue {
  showError: (error: unknown, customTitle?: string) => void;
  clearError: () => void;
}

const ErrorContext = createContext<ErrorContextValue | null>(null);

export function ErrorProvider({ children }: { children: ReactNode }) {
  const [currentError, setCurrentError] = useState<AppErrorInfo | null>(null);

  const showError = useCallback((error: unknown, customTitle?: string) => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    setCurrentError(parseAppError(error, customTitle));
  }, []);

  const clearError = useCallback(() => {
    setCurrentError(null);
  }, []);

  return (
    <ErrorContext.Provider value={{ showError, clearError }}>
      {children}
      <ErrorModalOverlay error={currentError} onDismiss={clearError} />
    </ErrorContext.Provider>
  );
}

export function useErrorModal(): ErrorContextValue {
  const ctx = useContext(ErrorContext);
  if (!ctx) {
    throw new Error('useErrorModal must be used inside ErrorProvider');
  }
  return ctx;
}
