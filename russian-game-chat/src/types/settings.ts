export interface UserSettings {
  appearance: {
    theme: 'dark' | 'light' | 'system';
    fontSize: number;
    compactMode: boolean;
  };
  notifications: {
    enablePush: boolean;
    soundEnabled: boolean;
    mentionsOnly: boolean;
  };
  privacy: {
    allowDMs: 'everyone' | 'friends' | 'none';
    showStatus: boolean;
  };
  voice: {
    inputDevice: string;
    outputDevice: string;
    noiseSuppression: boolean;
    echoCancellation: boolean;
  };
}