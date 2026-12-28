const build = Number(process.env.BUILD_NO || 1);
module.exports = {
  name: 'Pocket Tracker', slug: 'pocket-tracker', scheme: 'pockettracker', version: `1.1.${build}`,
  orientation: 'portrait', userInterfaceStyle: 'automatic', icon: './assets/icon.png', backgroundColor: '#f2f3f7', platforms: ['ios', 'android', 'web'],
  ios: { bundleIdentifier: 'com.ibrahimadel.pockettracker', buildNumber: String(build), supportsTablet: false, infoPlist: { CFBundleDevelopmentRegion: 'ar', ITSAppUsesNonExemptEncryption: false } },
  android: {
    package: 'com.ibrahimadel.pockettracker', versionCode: build,
    adaptiveIcon: { foregroundImage: './assets/android-fg.png', backgroundImage: './assets/android-bg.png', backgroundColor: '#1747c4' },
    blockedPermissions: ['android.permission.INTERNET', 'android.permission.READ_EXTERNAL_STORAGE', 'android.permission.WRITE_EXTERNAL_STORAGE', 'android.permission.SYSTEM_ALERT_WINDOW'],
  },
  plugins: [
    ['expo-localization', { supportsRTL: true, forcesRTL: true }],
    ['expo-notifications', { icon: './assets/notify.png', color: '#1d5be0', enableRemoteNotifications: false }],
    ['expo-splash-screen', { image: './assets/splash.png', imageWidth: 240, backgroundColor: '#1d56d8', dark: { backgroundColor: '#000000' } }],
    ['expo-local-authentication', { faceIDPermission: 'عشان تفتح Pocket Tracker بوشك بدل الرمز.' }],
    ['expo-widgets', { widgets: [{ name: 'PocketBudget', displayName: 'ميزانية الشهر', description: 'الباقي من ميزانيتك وزر إضافة سريع', ios: { supportedFamilies: ['systemSmall', 'systemMedium'] } }] }],
    'expo-sqlite', 'expo-sharing', 'expo-font', 'expo-status-bar', 'expo-system-ui', '@react-native-community/datetimepicker',
  ],
};
