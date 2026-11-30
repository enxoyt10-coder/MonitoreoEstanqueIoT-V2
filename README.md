# Water Tank Monitor

## 1. Datos del proyecto

| Campo | Información |
|---|---|
| Asignatura | TI3042 · Evaluación Sumativa 3 |
| Integrantes, sección y aportes | Datos por completar por el equipo |
| Problema | Supervisar el nivel de un estanque sin inspeccionarlo manualmente. |
| Solución | El ESP32 mide la distancia a la superficie. La app Android consulta la lectura y muestra el porcentaje de llenado después de calibrar. |
| Placa y sensor | ESP32-WROOM-32D y HC-SR04 montados con una protoboard. |
| Actuador disponible | LED integrado de la placa, si está presente. El accionamiento físico de la bomba está deshabilitado. |
| Enlace | Wi-Fi de 2,4 GHz, HTTP local, puerto 8080. |

## 2. Esquema de conexiones

![ESP32-WROOM-32D sobre protoboard y sensor HC-SR04 con conexiones 3V3 a VCC, GND a GND, D17 a ECHO y D18 a TRIG](docs/esquema-esp32-hc-sr04.png)

| Pin ESP32 | Pin del sensor | Función |
|---|---|---|
| 3V3 | VCC | Alimentación utilizada en el montaje documentado. |
| GND | GND | Tierra común. |
| D17 / GPIO17 | ECHO | Entrada del pulso de retorno. |
| D18 / GPIO18 | TRIG | Salida del pulso de disparo. |

El HC-SR04 estándar especifica 5 V en VCC. Si se usa a 5 V, instala primero un divisor con 1 kΩ entre ECHO y GPIO17 y 2 kΩ entre GPIO17 y GND. [Ficha del HC-SR04](https://cdn.sparkfun.com/datasheets/Sensors/Proximity/HCSR04.pdf) · [Ficha del ESP32-WROOM-32D](https://documentation.espressif.com/esp32-wroom-32d_esp32-wroom-32u_datasheet_en.pdf)

## 3. Protocolo de comunicación

La app solicita datos al ESP32 por HTTP. Las rutas de API devuelven JSON y los comandos POST aceptan cuerpos de hasta 1024 bytes. Cada medición se toma en el ESP32. La API entrega su estado y la última distancia válida del ciclo.

| Método y ruta | Parámetros | Respuesta |
|---|---|---|
| `GET /` | Ninguno | Página local de diagnóstico. |
| `GET /health`, `GET /api/sensor` | Ninguno | Estado del sensor, validez, distancia en cm, nivel calibrado si está disponible y estado de conexión. |
| `GET /api/calibration` | Ninguno | Estado de calibración y distancias de referencia. |
| `POST /api/calibration` | Token y `empty_distance_cm`, `full_distance_cm`. El firmware acepta valores mayores que 0 y hasta 600 cm, con al menos 5 cm de diferencia entre vacío y lleno. | Confirma la calibración y la guarda en flash. Para el montaje, usa referencias dentro del rango del sensor de 2 a 400 cm. |
| `GET /api/led` | Ninguno | Estado del LED. |
| `POST /api/led` | Token, objeto `params` y al menos un booleano `led_enabled` o `led_inverted`. | Confirma la configuración. El PWM depende de la medición real calibrada. |
| `POST /api/relay` | Token | HTTP 423, accionamiento físico bloqueado. |

El sensor puede devolver `ok`, `uncalibrated`, `invalid` o `no_response`. Si la lectura falla, la distancia se entrega como `null`. Un comando rechazado devuelve un código HTTP y un objeto con `status`, `error` y `detail`. Algunos casos son JSON inválido (400), token inválido (401), ruta inexistente (404), cuerpo demasiado grande (413) y calibración inválida (422).

## 4. Seguridad

| Control | Implementación | Cómo comprobarlo |
|---|---|---|
| Token para comandos POST | Usar `X-API-Key` o `Authorization: Bearer` con el token configurado. | Intentar guardar una calibración sin token y comprobar HTTP 401. |
| Bloqueo del relé | El firmware mantiene la salida física apagada y devuelve HTTP 423 en la ruta del relé cuando el token es válido. | Consultar el estado del relé y verificar que un comando autorizado reciba HTTP 423. |
| Configuración local | Crear `secrets.h` desde `secrets.example.h` y completar las claves localmente. | Ejecutar `git check-ignore esp32/WaterTankMonitor_LED/secrets.h`. |

Estas comprobaciones son pasos reproducibles. Los comandos que cambian configuración aplican mínimo privilegio mediante un token. La API local usa HTTP sin cifrado, por lo que debe ejecutarse en una red de confianza. Las consultas GET están disponibles para quien alcance el dispositivo.

## 5. Datos personales

| Dato | Uso y almacenamiento |
|---|---|
| Nombre y correo de cuenta | La app usa Firebase para autenticación y gestión de perfil. |
| Contraseña de cuenta | Se entrega al flujo de Firebase Authentication. |
| IP, puerto y token local del ESP32 | Se guardan en la configuración local de la app. El token se envía al ESP32 al ejecutar comandos protegidos. |
| Distancia, porcentaje y alertas | Viajan por HTTP en la red local. La app registra mediciones válidas y eventos en Firebase Realtime Database según su configuración. |

## 6. Reconexión y plan de contingencia

| Falla | Comportamiento y recuperación |
|---|---|
| El ESP32 pierde el Wi-Fi | Intenta reconectar. Si la red principal sigue sin conexión, inicia el punto de acceso de respaldo e imprime su IP. |
| La app pierde el enlace | Sigue consultando el ESP32 cada 3 s por defecto, con frecuencia configurable de 2 a 10 s. Señala lecturas antiguas tras 10 s. Si la IP cambió, actualízala en Ajustes. |
| El ESP32 reinicia | Recupera la calibración desde la flash y anuncia la IP en el Monitor Serie. |
| El sensor pierde el eco | La API informa el fallo y el firmware apaga la alerta del LED. Revisa alimentación, conexiones y posición del objetivo. |
| La app se cierra | La medición continúa en el ESP32. Al volver a abrir, la app usa la configuración guardada y retoma las consultas. |

El estado seguro del relé es apagado. El LED se apaga si no hay una lectura válida y calibrada.

## 7. Almacenamiento temporal sin conexión

La app guarda su configuración en `localStorage`. El ESP32 guarda en NVS la marca de calibración y dos distancias de referencia. Mantiene la lectura actual en RAM. La implementación actual carece de un búfer persistente de lecturas en el ESP32 y de una cola local SQLite para reenviar mediciones perdidas.

## 8. Consumo de energía

El prototipo se alimenta por USB y mantiene el Wi-Fi activo para responder a la app. No aplica una estimación de autonomía de batería.

| Componente | Dato de referencia | Uso |
|---|---|---|
| ESP32 | 240 mA típicos durante transmisión Wi-Fi 802.11b según la ficha de la serie ESP32. | Radio activa para responder consultas. |
| HC-SR04 | 15 mA nominales a 5 V según la ficha del sensor estándar. | Alimentación continua y disparos espaciados. |
| LED integrado | Corriente dependiente de la placa y del PWM. | Apagado en estado normal o sin lectura válida. |

La suma de las dos corrientes de referencia es **255 mA**. Es una suma orientativa de referencia durante transmisión y con el sensor en condiciones nominales, no una medición USB ni un promedio del montaje a 3,3 V. Faltan datos del tiempo en transmisión y del consumo de la placa. La app limita sus consultas y el firmware deja al menos 65 ms entre disparos dentro de un ciclo. [Ficha de la serie ESP32](https://documentation.espressif.com/esp32_datasheet_en.html) · [Ficha del HC-SR04](https://cdn.sparkfun.com/datasheets/Sensors/Proximity/HCSR04.pdf)

## 9. Compatibilidad

| Elemento | Configuración o prueba |
|---|---|
| Android mínimo del proyecto | `minSdk 24` (Android 7.0). |
| Android objetivo del proyecto | `targetSdk 36`. |
| Arquitecturas | Sin filtro ABI explícito en la configuración de la app. No se documentaron pruebas por arquitectura. |
| Teléfono de prueba | El equipo confirmó el funcionamiento de la app instalada. Modelo, versión de Android y arquitectura pendientes de registrar. |
| Firmware | Compilación verificada para ESP32 Dev Module con el paquete Espressif 3.3.12. |

## 10. Cómo compilar y ejecutar

### Firmware

1. En la carpeta [del firmware](esp32/WaterTankMonitor_LED), copia `secrets.example.h` como `secrets.h`. Completa SSID, contraseña, credenciales del punto de acceso de respaldo y token HTTP. Usa una contraseña de respaldo de al menos 8 caracteres.
2. Abre `WaterTankMonitor_LED.ino` en Arduino IDE 2.3.7. Instala **esp32 by Espressif Systems 3.3.12** y **ArduinoJson 7.4.3** desde sus gestores.
3. Selecciona **ESP32 Dev Module** y el puerto COM de la placa. Compila y sube el firmware.

### App Android

El instalable del proyecto es **Water Tank Monitor.apk**. Para generar uno desde el código, instala las dependencias de Node con `npm install`, ejecuta `npm run sync`, abre `android/` en Android Studio y genera el APK desde el menú **Build**. Consulta también la [guía de Android Studio](README_ANDROID_STUDIO.md).

### Demostración

1. Enciende el hotspot Wi-Fi en **2,4 GHz** y conecta el ESP32.
2. Abre el **Monitor Serie a 115200 baudios** y pulsa **EN/RESET**. Al obtener una IP, el firmware la muestra con el puerto y deja 10 s sin mensajes del sensor.
3. Desde el teléfono, comprueba `http://IP_DEL_ESP32:8080/api/sensor`. En la app, abre **Ajustes**, escribe la IP y el puerto **8080**, y prueba la conexión.
4. Ingresa el token y guarda las distancias reales de estanque vacío y lleno para visualizar el porcentaje.

## 11. Qué no funcionó y qué mejoraríamos

- El firmware original leía ECHO en GPIO19. El montaje usa GPIO17. Al corregirlo, el equipo confirmó que el sistema funcionó.
- La configuración Arduino Nano ESP32 intentaba subir por DFU. La placa utilizada carga por el puerto serie con **ESP32 Dev Module**.
- Queda por verificar el comportamiento en más versiones de Android, medir el consumo real y evaluar un almacenamiento temporal de lecturas sin conexión.
