# WaterTankMonitor — revisión de integración ESP32

## Cambios aplicados
- IP inicial actualizada a la última dirección observada: `10.184.73.50` (puede cambiar si el router reasigna la IP).
- Eliminada la IP antigua como respaldo silencioso en Ajustes.
- Validación de dirección IPv4 y puerto al guardar.
- Eliminado el token de ejemplo enviado automáticamente por el servicio HTTP.
- Los comandos LED requieren un token configurado en la aplicación; se informa del error en lugar de simular una autorización.
- Etiquetas de Ajustes corregidas: el token se define en el firmware y no necesariamente en `secrets.h`.

## Para probar
1. Conecta el móvil y el ESP32 a la misma red local y comprueba la IP actual en Monitor Serie.
2. En Ajustes, coloca IP y puerto 8080; guarda.
3. En el firmware, sustituye `API_AUTH_TOKEN` de ejemplo por un token privado y vuelve a cargarlo en el ESP32.
4. En Ajustes de la aplicación introduce exactamente el mismo token.
5. Pulsa «Probar conexión (/health)» y comprueba que responde el dispositivo.
6. Prueba alertas LED con la bomba físicamente desconectada.

## Límites de esta revisión
- No se ha probado con hardware real ni se ha verificado una compilación Android.
- El firmware mostrado dentro de la app no se ha reprogramado en tu placa: hay que subirlo por Arduino IDE.
- La interfaz web alojada en HTTPS puede sufrir bloqueos del navegador al acceder al ESP32 por HTTP local. Preferir APK Capacitor o pruebas desde una página local cuando sea necesario.
- El control de bomba y la lectura real del HC-SR04 requieren pruebas físicas y verificación de cableado; no se han alterado automáticamente.
- La IP actual puede cambiar; conviene reservarla en el punto de acceso o actualizar Ajustes.
