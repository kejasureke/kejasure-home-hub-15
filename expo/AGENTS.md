# Native phone app
- This app reads and writes shared data only through operations under src/routes/api/public/, because installed builds keep calling what they shipped with.
- Keep Despia code until the native app covers sign-in, requests, chats and purchases.
- Load expo-maps only behind the ExpoMaps native-module check in components/map/MapCanvas.tsx, with a .web twin that reports no map, because importing it where the module is missing closes the app.
