# EventFlow

## 1. API
cd api && npm install && npm start
Login de teste: admin@eventflow.com / 123456  (a API cria esse usuário e 3 categorias na 1ª execução)

## 2. App
npx create-expo-app@latest app --template blank   (em outra pasta; depois copie App.js e src/ por cima)
cd app
npx expo install @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs react-native-screens react-native-safe-area-context @react-native-async-storage/async-storage react-native-maps expo-image-picker
- Edite BASE_URL em src/api.js (IP do PC na mesma rede Wi-Fi, ou URL da API hospedada)
- npx expo start  -> abra no Expo Go

## 3. APK
npm i -g eas-cli && eas login && eas build:configure
No eas.json, no perfil "preview", coloque: "android": { "buildType": "apk" }
eas build -p android --profile preview
Mapa no APK: crie uma chave do Google Maps (Android) e coloque em app.json -> expo.android.config.googleMaps.apiKey
Na APK, a API precisa estar hospedada (HTTPS) ou acessível na rede; HTTP puro exige "usesCleartextTraffic" (expo-build-properties).
