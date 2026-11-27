#pragma once

/*
 * Plantilla de referencia para secrets.h (copiar y completar con datos reales)
 */

#define WIFI_SSID_STA         "TU_RED_WIFI_2_4GHZ"
#define WIFI_PASS_STA         "TU_CONTRASENA_WIFI"

#define WIFI_SSID_AP          "WaterTank-ESP32-AP"
#define WIFI_PASS_AP          "CAMBIAR_CLAVE_AP_MIN_8"

#define API_AUTH_TOKEN        "CAMBIAR_POR_TOKEN_SECRETO_32_CHARS"

#ifdef LED_BUILTIN
  #define ONBOARD_LED_PIN     LED_BUILTIN
#else
  #define ONBOARD_LED_PIN     2
#endif

#define ONBOARD_LED_INVERTED  false

#define PUMP_RELAY_PIN        26
#define PUMP_RELAY_ACTIVE_LOW false

#define PUMP_FAILSAFE_ENABLED    true
#define PUMP_FAILSAFE_TIMEOUT_MS 60000UL
