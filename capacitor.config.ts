import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.yusrb2.calctopsy',
  appName: 'Calctopsy',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;

