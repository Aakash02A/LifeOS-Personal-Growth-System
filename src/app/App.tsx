import { AppRoutes } from './routes';
import { SettingsProvider } from './SettingsContext';

export function LifeOSApp() {
  return (
    <SettingsProvider>
      <AppRoutes />
    </SettingsProvider>
  );
}
