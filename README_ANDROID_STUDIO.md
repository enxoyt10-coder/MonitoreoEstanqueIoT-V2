# 🚀 Guía Rápida para Abrir en Android Studio

Esta aplicación ha sido **completamente preparada y empaquetada** con su proyecto nativo de Android Studio listo para compilar. No necesitas instalar comandos adicionales en tu computadora si solo deseas generar el APK o probar en un emulador o teléfono.

---

## 📱 Pasos para Abrir y Ejecutar en Android Studio:

### 1. Descomprimir el archivo ZIP
Descarga y extrae el ZIP en cualquier carpeta de tu equipo (por ejemplo, en `Descargas/WaterTankMonitor` o `Escritorio/WaterTankMonitor`).

### 2. Abrir Android Studio
1. Inicia **Android Studio**.
2. En la pantalla de bienvenida, haz clic en **Open** (o desde la barra superior: **File** > **Open...**).
3. Selecciona la carpeta **`android`** que se encuentra dentro del proyecto:
   ```
   WaterTankMonitor/
   └── android/   <--- ¡SELECCIONA ESTA CARPETA!
   ```
4. Haz clic en **OK**.

### 3. Esperar la Sincronización de Gradle
- Android Studio leerá automáticamente `settings.gradle` y `build.gradle`.
- Verás en la barra inferior `"Gradle Sync in progress..."`.
- La configuración ya incluye un fallback offline para que no requiera `node_modules` ni conexión a herramientas web externas.

### 4. Ejecutar la Aplicación o Generar el APK
- **Para probar en Emulador o Celular:**
  1. Conecta tu celular Android por cable USB (con "Depuración USB" activa) o abre un emulador de Android Studio.
  2. Haz clic en el botón verde con el icono de Play **Run 'app' (▶)** en la barra superior.
- **Para generar el archivo APK instalable:**
  1. Ve al menú superior: **Build** > **Build Bundle(s) / APK(s)** > **Build APK(s)**.
  2. Al terminar, Android Studio mostrará un mensaje emergente abajo a la derecha: *"APK(s) generated successfully"*.
  3. Haz clic en **locate** para obtener el archivo `app-debug.apk` y pasarlo a cualquier teléfono Android.

---

## 🛠️ Configuraciones Técnicas Ya Listas en el Proyecto:

1. **Permisos de Android (`AndroidManifest.xml`):**
   - `android.permission.INTERNET` (comunicación con Firebase Realtime Database y ESP32).
   - `android.permission.ACCESS_NETWORK_STATE` y `android.permission.CHANGE_NETWORK_STATE`.
   - `android.permission.VIBRATE` (alertas hápticas del estanque).
   - `android:usesCleartextTraffic="true"` (permite comunicación directa con servidores HTTP locales del ESP32).

2. **Assets Web Precompilados:**
   - Todos los componentes, pantallas (Dashboard, Bomba, Historial, Alertas, Perfil), estilos Material Design 3 e iconos están compilados y ubicados dentro de:
     `android/app/src/main/assets/public/`

3. **Fallback Offline para Gradle:**
   - Incluye el módulo `capacitor-android` empaquetado directamente en la carpeta `android/capacitor-android`, permitiendo que Gradle compile sin requerir `npm install`.

4. **Firebase Realtime Database:**
   - Si deseas vincular tu propio archivo de Firebase de Android Studio, simplemente copia tu `google-services.json` dentro de `android/app/`. El script `build.gradle` lo detectará y aplicará el plugin de Google Services automáticamente.
