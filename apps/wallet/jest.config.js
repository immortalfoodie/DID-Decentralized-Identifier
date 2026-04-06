module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: [],
  testPathIgnorePatterns: ['/node_modules/', '/.expo/'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|expo(nent)?|expo-.*|@expo(nent)?/.*|expo-router|@expo-google-fonts/.*|@unimodules/.*|unimodules|react-native-svg|react-native-qrcode-svg|@noble/.*)/)'
  ]
};
