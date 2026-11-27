#pragma once

/*
 * =========================================================================
 * CONFIGURACIÓN PRIVADA DEL FIRMWARE - WaterTankMonitor ESP32
 * =========================================================================
 * IMPORTANTE:
 *  - Reemplaza los valores de ejemplo por tus credenciales reales antes
 *    de compilar y cargar en Arduino IDE.
 *  - NO subas este archivo con tus contraseñas reales a repositorios públicos.
 * =========================================================================
 */

// 1. Red Wi-Fi local (OBLIGATORIO: banda 2.4 GHz, el ESP32 no soporta 5 GHz)
#define WIFI_SSID_STA         "TU_RED_WIFI_2_4GHZ"
#define WIFI_PASS_STA         "TU_CONTRASENA_WIFI"

// 2. Red Wi-Fi de respaldo (Modo Access Point si falla la conexión STA)
#define WIFI_SSID_AP          "WaterTank-ESP32-AP"
#define WIFI_PASS_AP          "CAMBIAR_CLAVE_AP_MIN_8"  // Mínimo 8 caracteres (WPA2)

// 3. Token de autenticación HTTP para operaciones que modifican estado
//    (POST /api/led y POST /api/relay). Debe coincidir con el configurado
//    en Ajustes de WaterTankMonitor (cabecera X-API-Key o Authorization Bearer).
#define API_AUTH_TOKEN        "CAMBIAR_POR_TOKEN_SECRETO_32_CHARS"

// 4. Configuración de hardware específica de tu placa y módulo relé
//    IMPORTANTE: Verifica tu placa antes de fijar este GPIO.
//    - En muchas placas ESP32 DevKit v1 / NodeMCU-32S suele ser GPIO 2.
//    - Algunas placas usan otro pin o LED invertido (activo en LOW).
#ifdef LED_BUILTIN
  #define ONBOARD_LED_PIN     LED_BUILTIN
#else
  #define ONBOARD_LED_PIN     2
#endif

// Polaridad del LED integrado: false = activo HIGH (normal), true = activo LOW
#define ONBOARD_LED_INVERTED  false

// Pin y polaridad del relé de la bomba de agua
#define PUMP_RELAY_PIN        26
// IMPORTANTE: Verifica si tu módulo relé se activa con HIGH (false) o LOW (true)
#define PUMP_RELAY_ACTIVE_LOW false

// Política de seguridad ante pérdida de comunicación con la app (solo apaga si estaba ON)
#define PUMP_FAILSAFE_ENABLED    true
#define PUMP_FAILSAFE_TIMEOUT_MS 60000UL  // 60 segundos sin órdenes válidas -> apaga relé
