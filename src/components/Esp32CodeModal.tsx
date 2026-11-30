import React, { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Download,
  Cpu,
  Terminal,
  Zap,
  ShieldCheck,
} from 'lucide-react';

interface Esp32CodeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ESP32_SKETCH_CODE = `/*
 =========================================================================================
   PROYECTO: WaterTankMonitor - Firmware Completo para ESP32 Dev Module (Archivo Único)
   ARCHIVO: WaterTankMonitor_LED.ino

   HARDWARE REAL CONFIRMADO:
     - Placa: ESP32 Dev Module (ESP32 clásico)
     - Sensor Ultrasónico HC-SR04:
         * TRIG = GPIO 18 (salida)
         * ECHO = GPIO 19 (entrada - OBLIGATORIO divisor resistivo 5V -> 3.3V)
         * VCC  = 5V
         * GND  = GND común
     - LED Integrado: GPIO 2 (o LED_BUILTIN) con PWM real (0% / 30% / 100%)
       controlado EXCLUSIVAMENTE por mediciones reales válidas y calibradas del HC-SR04.
     - Relé Bomba: GPIO 26 (desactivado físicamente por seguridad hasta confirmación eléctrica)

   COMPATIBILIDAD:
     - Entorno: Arduino IDE (archivo único, sin dependencias locales externas)
     - Arduino ESP32 Core: v2.x y v3.x (detección automática de API LEDC PWM)
     - ArduinoJson: v6.x y v7.x
     - Wi-Fi: 2.4 GHz (Estación STA + Respaldo AP no bloqueante)
     - Servidor HTTP REST en puerto 8080 (CORS + Private Network Access)

   COMPORTAMIENTO AUTOMÁTICO DEL LED INTEGRADO (SOLO CON LECTURA REAL VÁLIDA Y CALIBRADA):
     - SIN CALIBRAR / FALLO SENSOR         : LED apagado      (0% PWM   -> duty   0/255)
     - NORMAL      (> 40.0%)              : LED apagado      (0% PWM   -> duty   0/255)
     - ADVERTENCIA (> 18.0% y <= 40.0%)   : LED atenuado     (30% PWM  -> duty  77/255)
     - CRÍTICO     (<= 18.0%)             : LED al máximo    (100% PWM -> duty 255/255)
 =========================================================================================
*/

#include <WiFi.h>
#include <WebServer.h>
#include <ArduinoJson.h>
#include <Preferences.h>
#include <math.h>
#include <string.h>

// =========================================================================
// 1. CONFIGURACIÓN PRINCIPAL (EDITA ESTOS VALORES ANTES DE SUBIR)
// =========================================================================

// Red Wi-Fi local (OBLIGATORIO: banda 2.4 GHz; el ESP32 clásico no soporta 5 GHz)
#define WIFI_SSID_STA         "TU_RED_WIFI_2_4GHZ"
#define WIFI_PASS_STA         "TU_CONTRASENA_WIFI"

// Red Wi-Fi de respaldo (Modo Punto de Acceso AP si falla la conexión STA)
#define WIFI_SSID_AP          "WaterTank-ESP32-AP"
#define WIFI_PASS_AP          "CAMBIAR_CLAVE_AP_MIN_8"  // Mínimo 8 caracteres (WPA2)

// Token de autenticación HTTP para comandos POST (/api/calibration, /api/led, /api/relay).
// Debe coincidir exactamente con "Token API (ESP32)" en Ajustes de WaterTankMonitor.
#define API_AUTH_TOKEN        "CAMBIAR_POR_TOKEN_SECRETO_32_CHARS"

// GPIO del LED integrado de la placa (por defecto LED_BUILTIN o GPIO 2)
#ifdef LED_BUILTIN
  #define ONBOARD_LED_PIN     LED_BUILTIN
#else
  #define ONBOARD_LED_PIN     2
#endif

// Polaridad del LED integrado: false = activo en HIGH (normal), true = activo en LOW
#define ONBOARD_LED_INVERTED  false

// Pines del sensor ultrasónico HC-SR04
#define HCSR04_TRIG_PIN       18
#define HCSR04_ECHO_PIN       19  // Usar divisor de voltaje 5V -> 3.3V en ECHO

// Pin y seguridad física del relé de la bomba de agua
#define PUMP_RELAY_PIN               26
#define PUMP_RELAY_ACTIVE_LOW        false
// SEGURIDAD: El accionamiento físico del relé está bloqueado hasta confirmar cableado y carga.
#define PUMP_RELAY_PHYSICAL_ENABLED  false

// =========================================================================
// 2. CONSTANTES DE HARDWARE, SENSOR, PWM Y SEGURIDAD HTTP
// =========================================================================
static const uint16_t HTTP_SERVER_PORT        = 8080;
static const size_t   MAX_BODY_BYTES          = 1024;

// Configuración PWM real (LEDC)
static const uint8_t  LED_PWM_CHANNEL         = 0;      // Usado en ESP32 Core 2.x
static const uint32_t LED_PWM_FREQ_HZ         = 5000;   // 5 kHz (sin parpadeo visible)
static const uint8_t  LED_PWM_RES_BITS        = 8;      // 0..255

// Parámetros físicos y de muestreo del HC-SR04
static const uint32_t HCSR04_PULSE_TIMEOUT_US = 30000UL; // ~5.1 m máx.
static const uint8_t  HCSR04_SAMPLE_COUNT     = 5;       // Muestras por ciclo para mediana
static const float    HCSR04_MIN_CM           = 2.0f;    // Rango mínimo HC-SR04
static const float    HCSR04_MAX_CM           = 400.0f;  // Rango máximo HC-SR04
static const uint32_t SENSOR_SAMPLE_MS        = 1500UL;  // Muestreo cada 1.5 s
static const uint32_t READING_STALE_MS        = 10000UL; // Invalidar si supera 10 s sin lectura válida

// Límites válidos para calibración de estanque (cm desde el sensor superior)
static const float    CAL_MAX_DISTANCE_CM     = 600.0f;
static const float    CAL_MIN_SPAN_CM         = 5.0f;

// Niveles lógicos seguros del relé
static const uint8_t  RELAY_ON_LEVEL          = PUMP_RELAY_ACTIVE_LOW ? LOW  : HIGH;
static const uint8_t  RELAY_OFF_LEVEL         = PUMP_RELAY_ACTIVE_LOW ? HIGH : LOW;

// Tiempos Wi-Fi no bloqueantes
static const uint32_t WIFI_CONNECT_BOOT_MS    = 15000UL;
static const uint32_t WIFI_RECONNECT_MS       = 20000UL;

// Cabeceras HTTP a recolectar por WebServer
static const char* COLLECTED_HEADERS[] = {
  "X-API-Key",
  "Authorization",
  "Access-Control-Request-Private-Network"
};

// =========================================================================
// 3. ESTADO GLOBAL DEL SISTEMA (SIN VALORES SIMULADOS)
// =========================================================================
enum AlertLevel : uint8_t {
  LEVEL_NONE     = 0,   // Sin lectura válida o sin calibrar
  LEVEL_NORMAL   = 1,   // > 40.0%
  LEVEL_MEDIUM   = 2,   // > 18.0% y <= 40.0%
  LEVEL_CRITICAL = 3    // <= 18.0%
};

enum SensorHealth : uint8_t {
  SENSOR_INIT         = 0,
  SENSOR_OK           = 1,
  SENSOR_NO_RESPONSE  = 2,
  SENSOR_INVALID      = 3,
  SENSOR_UNCALIBRATED = 4
};

WebServer   server(HTTP_SERVER_PORT);
Preferences prefs;

// Estado LED integrado
static bool         g_ledEnabled          = true;
static bool         g_ledInverted         = ONBOARD_LED_INVERTED;
static AlertLevel   g_currentAlert        = LEVEL_NONE;
static uint8_t      g_currentDuty         = 0;

// Estado Sensor HC-SR04 real
static SensorHealth g_sensorHealth        = SENSOR_INIT;
static bool         g_readingValid        = false;
static float        g_lastDistanceCm      = 0.0f;
static float        g_lastWaterPct        = 0.0f;
static bool         g_hasWaterPct         = false;
static bool         g_hasEverValidRead    = false;
static uint32_t     g_lastValidReadingMs  = 0;
static uint32_t     g_lastSampleCycleMs   = 0;

// Estado Calibración Persistente (NVS Preferences)
static bool         g_calibrated          = false;
static float        g_emptyDistanceCm     = 0.0f;
static float        g_fullDistanceCm      = 0.0f;

// Estado Relé (Bloqueado físicamente)
static bool         g_pumpRelayActive     = false;

// Estado Wi-Fi
static bool         g_apFallbackActive    = false;
static uint32_t     g_lastWifiCheckMs     = 0;
static wl_status_t  g_lastWifiStatus      = WL_IDLE_STATUS;

// =========================================================================
// 4. UTILIDADES DE SEGURIDAD Y COMPATIBILIDAD ARDUINOJSON (v6 y v7)
// =========================================================================
#if defined(ARDUINOJSON_VERSION_MAJOR) && (ARDUINOJSON_VERSION_MAJOR >= 7)
  #define JSON_DOC_SMALL JsonDocument
  #define JSON_DOC_LARGE JsonDocument
#else
  #define JSON_DOC_SMALL StaticJsonDocument<384>
  #define JSON_DOC_LARGE StaticJsonDocument<1024>
#endif

static bool constantTimeEquals(const char* a, const char* b) {
  if (a == nullptr || b == nullptr) return false;
  size_t lenA = strlen(a);
  size_t lenB = strlen(b);
  size_t maxLen = (lenA > lenB) ? lenA : lenB;
  volatile uint8_t diff = (uint8_t)(lenA ^ lenB);
  for (size_t i = 0; i < maxLen; i++) {
    uint8_t ca = (i < lenA) ? (uint8_t)a[i] : 0;
    uint8_t cb = (i < lenB) ? (uint8_t)b[i] : 0;
    diff |= (uint8_t)(ca ^ cb);
  }
  return diff == 0;
}

static bool isTokenConfigured() {
  return (strlen(API_AUTH_TOKEN) > 0) &&
         (strcmp(API_AUTH_TOKEN, "CAMBIAR_POR_TOKEN_SECRETO_32_CHARS") != 0);
}

static bool isRequestAuthorized(const char* bodyToken = nullptr) {
  if (server.hasHeader("X-API-Key")) {
    String key = server.header("X-API-Key");
    if (constantTimeEquals(key.c_str(), API_AUTH_TOKEN)) {
      return true;
    }
  }

  if (server.hasHeader("Authorization")) {
    String auth = server.header("Authorization");
    if (auth.startsWith("Bearer ")) {
      String bearer = auth.substring(7);
      if (constantTimeEquals(bearer.c_str(), API_AUTH_TOKEN)) {
        return true;
      }
    }
  }

  if (bodyToken != nullptr && constantTimeEquals(bodyToken, API_AUTH_TOKEN)) {
    return true;
  }

  return false;
}

// =========================================================================
// 5. CALIBRACIÓN Y CÁLCULO DE NIVEL REAL
// =========================================================================
static bool isCalibrationValid(float emptyCm, float fullCm) {
  if (!isfinite(emptyCm) || !isfinite(fullCm)) return false;
  if (emptyCm <= 0.0f || fullCm <= 0.0f) return false;
  if (emptyCm > CAL_MAX_DISTANCE_CM || fullCm > CAL_MAX_DISTANCE_CM) return false;
  if ((emptyCm - fullCm) < CAL_MIN_SPAN_CM) return false;
  return true;
}

static float computeWaterPercent(float distanceCm, float emptyCm, float fullCm) {
  float span = emptyCm - fullCm;
  if (span <= 0.0f) return 0.0f;
  float pct = ((emptyCm - distanceCm) / span) * 100.0f;
  if (pct < 0.0f) pct = 0.0f;
  if (pct > 100.0f) pct = 100.0f;
  return roundf(pct * 10.0f) / 10.0f;
}

static void loadCalibrationFromNvs() {
  prefs.begin("wtm_cal", true);
  bool  calFlag = prefs.getBool("valid", false);
  float emptyCm = prefs.getFloat("empty_cm", 0.0f);
  float fullCm  = prefs.getFloat("full_cm", 0.0f);
  prefs.end();

  if (calFlag && isCalibrationValid(emptyCm, fullCm)) {
    g_calibrated      = true;
    g_emptyDistanceCm = emptyCm;
    g_fullDistanceCm  = fullCm;
  } else {
    g_calibrated      = false;
    g_emptyDistanceCm = 0.0f;
    g_fullDistanceCm  = 0.0f;
  }
}

static bool saveCalibrationToNvs(float emptyCm, float fullCm) {
  if (!isCalibrationValid(emptyCm, fullCm)) return false;
  prefs.begin("wtm_cal", false);
  prefs.putBool("valid", true);
  prefs.putFloat("empty_cm", emptyCm);
  prefs.putFloat("full_cm", fullCm);
  prefs.end();

  g_calibrated      = true;
  g_emptyDistanceCm = emptyCm;
  g_fullDistanceCm  = fullCm;
  return true;
}

static void clearCalibrationInNvs() {
  prefs.begin("wtm_cal", false);
  prefs.clear();
  prefs.end();

  g_calibrated      = false;
  g_emptyDistanceCm = 0.0f;
  g_fullDistanceCm  = 0.0f;
  g_hasWaterPct     = false;
  g_lastWaterPct    = 0.0f;
}

// =========================================================================
// 6. CONTROL HARDWARE: PWM REAL (CORE 2.x / 3.x) Y RELÉ BLOQUEADO
// =========================================================================
static void initLedPwm() {
#if defined(ESP_ARDUINO_VERSION_MAJOR) && (ESP_ARDUINO_VERSION_MAJOR >= 3)
  ledcAttach(ONBOARD_LED_PIN, LED_PWM_FREQ_HZ, LED_PWM_RES_BITS);
#else
  ledcSetup(LED_PWM_CHANNEL, LED_PWM_FREQ_HZ, LED_PWM_RES_BITS);
  ledcAttachPin(ONBOARD_LED_PIN, LED_PWM_CHANNEL);
#endif
}

static void writeLedPwmRaw(uint8_t duty255) {
  uint8_t physicalDuty = g_ledInverted ? (uint8_t)(255 - duty255) : duty255;
#if defined(ESP_ARDUINO_VERSION_MAJOR) && (ESP_ARDUINO_VERSION_MAJOR >= 3)
  ledcWrite(ONBOARD_LED_PIN, physicalDuty);
#else
  ledcWrite(LED_PWM_CHANNEL, physicalDuty);
#endif
}

static void applyLedOutput(uint8_t logicalDuty255) {
  g_currentDuty = logicalDuty255;
  writeLedPwmRaw(logicalDuty255);
}

static AlertLevel classifyWaterLevel(float pct) {
  if (pct <= 18.0f) {
    return LEVEL_CRITICAL;
  } else if (pct <= 40.0f) {
    return LEVEL_MEDIUM;
  }
  return LEVEL_NORMAL;
}

static const char* alertLevelToStr(AlertLevel level) {
  switch (level) {
    case LEVEL_CRITICAL: return "critical";
    case LEVEL_MEDIUM:   return "medium";
    case LEVEL_NORMAL:   return "normal";
    default:             return "none";
  }
}

static const char* sensorHealthToStr(SensorHealth h) {
  switch (h) {
    case SENSOR_OK:           return "ok";
    case SENSOR_NO_RESPONSE:  return "no_response";
    case SENSOR_INVALID:      return "invalid";
    case SENSOR_UNCALIBRATED: return "uncalibrated";
    default:                  return "no_response";
  }
}

static void evaluateAndApplyLedFromSensor() {
  if (!g_readingValid || !g_calibrated || !g_hasWaterPct) {
    g_currentAlert = LEVEL_NONE;
    applyLedOutput(0);
    return;
  }

  g_currentAlert = classifyWaterLevel(g_lastWaterPct);
  if (!g_ledEnabled) {
    applyLedOutput(0);
    return;
  }

  switch (g_currentAlert) {
    case LEVEL_NORMAL:
      applyLedOutput(0);    // 0% PWM (Apagado)
      break;
    case LEVEL_MEDIUM:
      applyLedOutput(77);   // ~30% PWM (77 / 255)
      break;
    case LEVEL_CRITICAL:
      applyLedOutput(255);  // 100% PWM (255 / 255)
      break;
    default:
      applyLedOutput(0);
      break;
  }
}

static void setPumpRelaySafeOff() {
  g_pumpRelayActive = false;
  digitalWrite(PUMP_RELAY_PIN, RELAY_OFF_LEVEL);
}

// =========================================================================
// 7. LECTURA REAL DEL SENSOR ULTRASÓNICO HC-SR04 (MEDIANA + VALIDACIÓN)
// =========================================================================
static float readSingleHcSr04Cm(bool& timedOut) {
  digitalWrite(HCSR04_TRIG_PIN, LOW);
  delayMicroseconds(4);
  digitalWrite(HCSR04_TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(HCSR04_TRIG_PIN, LOW);

  unsigned long durationUs = pulseIn(HCSR04_ECHO_PIN, HIGH, HCSR04_PULSE_TIMEOUT_US);
  if (durationUs == 0UL) {
    timedOut = true;
    return -1.0f;
  }
  timedOut = false;
  return ((float)durationUs * 0.0343f) * 0.5f;
}

static void sortFloatArray(float* arr, uint8_t count) {
  for (uint8_t i = 0; i < count; i++) {
    for (uint8_t j = i + 1; j < count; j++) {
      if (arr[j] < arr[i]) {
        float tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
      }
    }
  }
}

static void sampleHcSr04AndUpdateState() {
  float   validSamples[HCSR04_SAMPLE_COUNT];
  uint8_t validCount   = 0;
  uint8_t timeoutCount = 0;

  for (uint8_t i = 0; i < HCSR04_SAMPLE_COUNT; i++) {
    bool timedOut = false;
    float d = readSingleHcSr04Cm(timedOut);
    if (timedOut) {
      timeoutCount++;
    } else if (isfinite(d) && d >= HCSR04_MIN_CM && d <= HCSR04_MAX_CM) {
      validSamples[validCount++] = d;
    }
    if (i + 1 < HCSR04_SAMPLE_COUNT) {
      delay(20);
      server.handleClient();
    }
  }

  if (validCount >= 2) {
    sortFloatArray(validSamples, validCount);
    float medianCm = validSamples[validCount / 2];
    medianCm = roundf(medianCm * 10.0f) / 10.0f;

    g_lastDistanceCm     = medianCm;
    g_readingValid       = true;
    g_hasEverValidRead   = true;
    g_lastValidReadingMs = millis();

    if (g_calibrated) {
      g_lastWaterPct = computeWaterPercent(medianCm, g_emptyDistanceCm, g_fullDistanceCm);
      g_hasWaterPct  = true;
      g_sensorHealth = SENSOR_OK;
    } else {
      g_hasWaterPct  = false;
      g_lastWaterPct = 0.0f;
      g_sensorHealth = SENSOR_UNCALIBRATED;
    }
  } else {
    g_readingValid = false;
    g_hasWaterPct  = false;
    g_lastWaterPct = 0.0f;
    g_sensorHealth = (timeoutCount >= HCSR04_SAMPLE_COUNT - 1) ? SENSOR_NO_RESPONSE : SENSOR_INVALID;
  }

  evaluateAndApplyLedFromSensor();
}

static void pollSensorPeriodically() {
  uint32_t now = millis();
  if ((uint32_t)(now - g_lastSampleCycleMs) >= SENSOR_SAMPLE_MS) {
    g_lastSampleCycleMs = now;
    sampleHcSr04AndUpdateState();
  }

  if (g_readingValid && g_hasEverValidRead && (uint32_t)(now - g_lastValidReadingMs) > READING_STALE_MS) {
    g_readingValid = false;
    g_hasWaterPct  = false;
    g_sensorHealth = SENSOR_NO_RESPONSE;
    evaluateAndApplyLedFromSensor();
  }
}

// =========================================================================
// 8. RESPUESTAS HTTP ESTÁNDAR, CORS Y PRIVATE NETWORK ACCESS
// =========================================================================
static void sendCommonSecurityAndCorsHeaders() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type, X-API-Key, Authorization");
  server.sendHeader("Access-Control-Allow-Private-Network", "true");
  server.sendHeader("Cache-Control", "no-store");
}

static void handleOptionsPreflight() {
  sendCommonSecurityAndCorsHeaders();
  server.send(204);
}

static void sendJsonError(int httpCode, const char* errorCode, const char* detail) {
  sendCommonSecurityAndCorsHeaders();
  JSON_DOC_SMALL doc;
  doc["status"] = "error";
  doc["error"]  = errorCode;
  doc["detail"] = detail;

  char buffer[320];
  size_t len = serializeJson(doc, buffer, sizeof(buffer));
  server.send(httpCode, "application/json", (len > 0) ? buffer : "{\\"status\\":\\"error\\"}");
}

static void populateSensorTelemetryJson(JsonDocument& doc) {
  bool staConnected = (WiFi.status() == WL_CONNECTED);
  IPAddress activeIp = staConnected ? WiFi.localIP() : WiFi.softAPIP();
  char ipStr[20];
  snprintf(ipStr, sizeof(ipStr), "%u.%u.%u.%u", activeIp[0], activeIp[1], activeIp[2], activeIp[3]);

  doc["status"]                 = "ok";
  doc["device"]                 = "ESP32-NODE-01";
  doc["sensor_type"]            = "HC-SR04";
  doc["sensor_trig_pin"]        = (int)HCSR04_TRIG_PIN;
  doc["sensor_echo_pin"]        = (int)HCSR04_ECHO_PIN;
  doc["sensor_status"]          = sensorHealthToStr(g_sensorHealth);
  doc["valid"]                  = g_readingValid;
  doc["calibrated"]             = g_calibrated;

  if (g_readingValid) {
    doc["distance_cm"] = g_lastDistanceCm;
  } else {
    doc["distance_cm"] = nullptr;
  }

  if (g_calibrated) {
    doc["empty_distance_cm"] = g_emptyDistanceCm;
    doc["full_distance_cm"]  = g_fullDistanceCm;
  } else {
    doc["empty_distance_cm"] = nullptr;
    doc["full_distance_cm"]  = nullptr;
  }

  if (g_readingValid && g_calibrated && g_hasWaterPct) {
    doc["water_level_pct"] = g_lastWaterPct;
    doc["alert_level"]     = alertLevelToStr(g_currentAlert);
  } else {
    doc["water_level_pct"] = nullptr;
    doc["alert_level"]     = nullptr;
  }

  if (g_hasEverValidRead) {
    doc["reading_age_ms"] = (uint32_t)(millis() - g_lastValidReadingMs);
  } else {
    doc["reading_age_ms"] = nullptr;
  }

  doc["led_pin"]                = (int)ONBOARD_LED_PIN;
  doc["led_enabled"]            = g_ledEnabled;
  doc["led_inverted"]           = g_ledInverted;
  doc["duty_255"]               = g_currentDuty;
  doc["duty_pct"]               = (g_currentDuty * 100) / 255;
  doc["relay_pin"]              = (int)PUMP_RELAY_PIN;
  doc["relay_state"]            = g_pumpRelayActive;
  doc["relay_physical_enabled"] = PUMP_RELAY_PHYSICAL_ENABLED;
  doc["token_configured"]       = isTokenConfigured();
  doc["wifi_connected"]         = staConnected;
  doc["ap_active"]              = g_apFallbackActive;
  doc["ip"]                     = ipStr;
  doc["rssi"]                   = staConnected ? WiFi.RSSI() : 0;
  doc["uptime_ms"]              = millis();
}

// =========================================================================
// 9. PÁGINA WEB DE DIAGNÓSTICO REAL INTEGRADA (SOLO SENSOR REAL)
// =========================================================================
static const char WEB_UI_HTML[] PROGMEM = R"rawliteral(<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>WaterTankMonitor ESP32 — Sensor Real HC-SR04</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#0b1120;color:#e2e8f0;margin:0;padding:16px}
    .card{max-width:440px;margin:0 auto;background:#111a2e;border:1px solid #1e293b;border-radius:18px;padding:18px;box-shadow:0 12px 28px rgba(0,0,0,.45)}
    h1{font-size:18px;margin:0 0 4px;color:#38bdf8}
    .sub{font-size:12px;color:#94a3b8;margin:0 0 14px}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px}
    .stat{background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:10px}
    .lbl{font-size:10px;color:#64748b;text-transform:uppercase;display:block;margin-bottom:3px}
    .val{font-size:13px;font-weight:700;font-family:monospace}
    label{display:block;font-size:11px;color:#94a3b8;margin-bottom:5px}
    input{width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid #334155;background:#0f172a;color:#f8fafc;font-family:monospace;font-size:12px;margin-bottom:10px}
    .row{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    .btn{display:block;width:100%;padding:11px;margin:6px 0;border:0;border-radius:12px;font-size:12px;font-weight:700;cursor:pointer}
    .pri{background:#0284c7;color:#fff}
    .sec{background:#1e293b;color:#cbd5e1}
    .msg{margin-top:10px;padding:10px;border-radius:10px;font-size:12px;background:#0f172a;border:1px solid #1e293b;min-height:18px}
  </style>
</head>
<body>
  <div class="card">
    <h1>WaterTankMonitor ESP32</h1>
    <p class="sub">Diagnóstico directo del sensor HC-SR04 (GPIO 18/19) y calibración NVS</p>

    <div class="grid">
      <div class="stat"><span class="lbl">Estado Sensor</span><span class="val" id="stSens">-</span></div>
      <div class="stat"><span class="lbl">Distancia Real</span><span class="val" id="stDist">-</span></div>
      <div class="stat"><span class="lbl">Nivel Estanque</span><span class="val" id="stPct">-</span></div>
      <div class="stat"><span class="lbl">LED GPIO 2</span><span class="val" id="stPwm">-</span></div>
      <div class="stat"><span class="lbl">Calibración</span><span class="val" id="stCal">-</span></div>
      <div class="stat"><span class="lbl">Wi-Fi / IP</span><span class="val" id="stIp">-</span></div>
    </div>

    <label for="tok">Token API (X-API-Key configurado en el sketch)</label>
    <input id="tok" type="password" placeholder="Ingresa tu API_AUTH_TOKEN">

    <div class="row">
      <div>
        <label for="emptyCm">Distancia Vacío (cm)</label>
        <input id="emptyCm" type="number" step="0.1" placeholder="Ej. 200">
      </div>
      <div>
        <label for="fullCm">Distancia Lleno (cm)</label>
        <input id="fullCm" type="number" step="0.1" placeholder="Ej. 20">
      </div>
    </div>

    <button class="btn pri" onclick="saveCal()">Guardar Calibración Real (POST /api/calibration)</button>
    <button class="btn sec" onclick="toggleInvert()">Invertir Polaridad LED</button>
    <button class="btn sec" onclick="refreshStatus()">Actualizar Lectura (/api/sensor)</button>

    <div class="msg" id="msg">Esperando lectura real...</div>
  </div>

  <script>
    const tokEl = document.getElementById('tok');
    tokEl.value = sessionStorage.getItem('wtm_tok') || '';
    tokEl.addEventListener('input', () => sessionStorage.setItem('wtm_tok', tokEl.value));
    let currInv = false;

    async function refreshStatus() {
      try {
        const r = await fetch('/api/sensor');
        const d = await r.json();
        document.getElementById('stSens').textContent = (d.sensor_status || '-').toUpperCase();
        document.getElementById('stDist').textContent = (d.distance_cm !== null && d.distance_cm !== undefined) ? (d.distance_cm + ' cm') : 'SIN DATOS';
        document.getElementById('stPct').textContent = (d.water_level_pct !== null && d.water_level_pct !== undefined) ? (d.water_level_pct + '%') : 'SIN CALIBRAR';
        document.getElementById('stPwm').textContent = d.duty_pct + '% (' + (d.alert_level || 'off').toUpperCase() + ')';
        document.getElementById('stCal').textContent = d.calibrated ? (d.full_distance_cm + '-' + d.empty_distance_cm + 'cm') : 'NO CALIBRADO';
        document.getElementById('stIp').textContent = d.ip || '-';
        currInv = !!d.led_inverted;
      } catch (e) {
        document.getElementById('msg').textContent = 'Error consultando /api/sensor';
      }
    }

    async function saveCal() {
      const msg = document.getElementById('msg');
      const emptyVal = parseFloat(document.getElementById('emptyCm').value);
      const fullVal  = parseFloat(document.getElementById('fullCm').value);
      try {
        const r = await fetch('/api/calibration', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-API-Key': tokEl.value.trim() },
          body: JSON.stringify({ empty_distance_cm: emptyVal, full_distance_cm: fullVal })
        });
        const d = await r.json();
        msg.textContent = r.ok ? ('Calibración guardada: vacío=' + d.empty_distance_cm + 'cm, lleno=' + d.full_distance_cm + 'cm') : ('Error HTTP ' + r.status + ': ' + (d.detail || d.error));
        refreshStatus();
      } catch (e) {
        msg.textContent = 'Error enviando calibración';
      }
    }

    async function toggleInvert() {
      const msg = document.getElementById('msg');
      try {
        const r = await fetch('/api/led', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-API-Key': tokEl.value.trim() },
          body: JSON.stringify({ params: { led_inverted: !currInv } })
        });
        const d = await r.json();
        msg.textContent = r.ok ? ('Polaridad LED: ' + (d.led_inverted ? 'Activo LOW' : 'Activo HIGH')) : ('Error HTTP ' + r.status + ': ' + (d.detail || d.error));
        refreshStatus();
      } catch (e) {
        msg.textContent = 'Error invirtiendo polaridad LED';
      }
    }

    refreshStatus();
    setInterval(refreshStatus, 2500);
  </script>
</body>
</html>)rawliteral";

static void handleRootPage() {
  sendCommonSecurityAndCorsHeaders();
  server.send_P(200, "text/html; charset=utf-8", WEB_UI_HTML);
}

// =========================================================================
// 10. ENDPOINTS HTTP REST
// =========================================================================
static void handleHealthCheck() {
  sendCommonSecurityAndCorsHeaders();
  JSON_DOC_LARGE doc;
  populateSensorTelemetryJson(doc);

  char output[768];
  serializeJson(doc, output, sizeof(output));
  server.send(200, "application/json", output);
}

static void handleGetSensor() {
  sendCommonSecurityAndCorsHeaders();
  JSON_DOC_LARGE doc;
  populateSensorTelemetryJson(doc);

  char output[768];
  serializeJson(doc, output, sizeof(output));
  server.send(200, "application/json", output);
}

static void handleGetCalibration() {
  sendCommonSecurityAndCorsHeaders();
  JSON_DOC_SMALL doc;
  doc["status"]     = "ok";
  doc["calibrated"] = g_calibrated;
  if (g_calibrated) {
    doc["empty_distance_cm"] = g_emptyDistanceCm;
    doc["full_distance_cm"]  = g_fullDistanceCm;
  } else {
    doc["empty_distance_cm"] = nullptr;
    doc["full_distance_cm"]  = nullptr;
  }

  char output[256];
  serializeJson(doc, output, sizeof(output));
  server.send(200, "application/json", output);
}

static void handlePostCalibration() {
  if (server.hasHeader("Content-Length") && server.header("Content-Length").toInt() > (long)MAX_BODY_BYTES) {
    sendJsonError(413, "payload_too_large", "El cuerpo JSON excede 1024 bytes.");
    return;
  }

  const String& body = server.arg("plain");
  if (body.length() == 0 || body.length() > MAX_BODY_BYTES) {
    sendJsonError(body.length() == 0 ? 400 : 413,
                  body.length() == 0 ? "empty_body" : "payload_too_large",
                  body.length() == 0 ? "Se requiere un cuerpo JSON válido." : "El cuerpo JSON excede 1024 bytes.");
    return;
  }

  JSON_DOC_LARGE doc;
  DeserializationError err = deserializeJson(doc, body);
  if (err || !doc.is<JsonObject>()) {
    sendJsonError(400, "invalid_json", "JSON malformado o estructura raíz inválida.");
    return;
  }

  const char* bodyToken = doc["auth_token"].is<const char*>() ? doc["auth_token"].as<const char*>() : nullptr;
  if (!isRequestAuthorized(bodyToken)) {
    sendJsonError(401, "unauthorized", "Token inválido o ausente en X-API-Key / Authorization.");
    return;
  }

  if (!doc["reset"].isNull() && doc["reset"].is<bool>() && doc["reset"].as<bool>()) {
    clearCalibrationInNvs();
    if (g_readingValid) {
      g_sensorHealth = SENSOR_UNCALIBRATED;
    }
    evaluateAndApplyLedFromSensor();
    sendCommonSecurityAndCorsHeaders();
    JSON_DOC_SMALL resp;
    resp["status"]     = "ok";
    resp["calibrated"] = false;
    char output[192];
    serializeJson(resp, output, sizeof(output));
    server.send(200, "application/json", output);
    return;
  }

  if (doc["empty_distance_cm"].isNull() || doc["full_distance_cm"].isNull() ||
      (!doc["empty_distance_cm"].is<float>() && !doc["empty_distance_cm"].is<int>()) ||
      (!doc["full_distance_cm"].is<float>() && !doc["full_distance_cm"].is<int>())) {
    sendJsonError(422, "invalid_calibration", "empty_distance_cm y full_distance_cm deben ser numéricos.");
    return;
  }

  float emptyCm = doc["empty_distance_cm"].as<float>();
  float fullCm  = doc["full_distance_cm"].as<float>();
  if (!isCalibrationValid(emptyCm, fullCm)) {
    sendJsonError(422, "invalid_calibration_range",
                  "Calibración inválida: ambos > 0, <= 600 cm y empty_distance_cm > full_distance_cm + 5 cm.");
    return;
  }

  saveCalibrationToNvs(emptyCm, fullCm);

  if (g_readingValid) {
    g_lastWaterPct = computeWaterPercent(g_lastDistanceCm, g_emptyDistanceCm, g_fullDistanceCm);
    g_hasWaterPct  = true;
    g_sensorHealth = SENSOR_OK;
  }
  evaluateAndApplyLedFromSensor();

  Serial.printf("[CAL] Guardada en NVS: vacio=%.1f cm | lleno=%.1f cm\\n", g_emptyDistanceCm, g_fullDistanceCm);

  sendCommonSecurityAndCorsHeaders();
  JSON_DOC_LARGE resp;
  populateSensorTelemetryJson(resp);
  char output[768];
  serializeJson(resp, output, sizeof(output));
  server.send(200, "application/json", output);
}

static void handleGetLedState() {
  sendCommonSecurityAndCorsHeaders();
  JSON_DOC_SMALL doc;
  doc["status"]       = "ok";
  doc["led_pin"]      = (int)ONBOARD_LED_PIN;
  doc["led_enabled"]  = g_ledEnabled;
  doc["led_inverted"] = g_ledInverted;
  doc["alert_level"]  = alertLevelToStr(g_currentAlert);
  doc["duty_255"]     = g_currentDuty;
  doc["duty_pct"]     = (g_currentDuty * 100) / 255;
  doc["real_sensor_driven"] = true;

  char output[256];
  serializeJson(doc, output, sizeof(output));
  server.send(200, "application/json", output);
}

static void handlePostAlertLed() {
  const String& body = server.arg("plain");
  if (body.length() == 0 || body.length() > MAX_BODY_BYTES) {
    sendJsonError(body.length() == 0 ? 400 : 413,
                  body.length() == 0 ? "empty_body" : "payload_too_large",
                  body.length() == 0 ? "Se requiere un cuerpo JSON válido." : "El cuerpo JSON excede 1024 bytes.");
    return;
  }

  JSON_DOC_LARGE doc;
  DeserializationError err = deserializeJson(doc, body);
  if (err || !doc.is<JsonObject>()) {
    sendJsonError(400, "invalid_json", "JSON malformado.");
    return;
  }

  const char* bodyToken = doc["auth_token"].is<const char*>() ? doc["auth_token"].as<const char*>() : nullptr;
  if (!isRequestAuthorized(bodyToken)) {
    sendJsonError(401, "unauthorized", "Token inválido o ausente.");
    return;
  }

  JsonVariantConst params = doc["params"].is<JsonObjectConst>() ? doc["params"].as<JsonVariantConst>() : doc.as<JsonVariantConst>();
  if (!params.is<JsonObjectConst>()) {
    sendJsonError(422, "invalid_params", "El campo params debe ser un objeto.");
    return;
  }

  if (!params["led_pin"].isNull() || !params["pin"].isNull()) {
    sendJsonError(403, "gpio_locked", "El cambio dinámico de GPIO por HTTP está bloqueado por seguridad.");
    return;
  }

  // Bloquear porcentajes o niveles simulados sobre el LED
  if (!params["water_level_pct"].isNull() || !params["alert_level"].isNull()) {
    sendJsonError(403, "simulated_override_disabled",
                  "El LED solo responde a mediciones reales calibradas del sensor HC-SR04.");
    return;
  }

  bool hasUpdate = false;
  if (!params["led_enabled"].isNull()) {
    if (!params["led_enabled"].is<bool>()) {
      sendJsonError(422, "invalid_type", "led_enabled debe ser booleano.");
      return;
    }
    g_ledEnabled = params["led_enabled"].as<bool>();
    hasUpdate = true;
  }

  if (!params["led_inverted"].isNull()) {
    if (!params["led_inverted"].is<bool>()) {
      sendJsonError(422, "invalid_type", "led_inverted debe ser booleano.");
      return;
    }
    g_ledInverted = params["led_inverted"].as<bool>();
    hasUpdate = true;
  }

  if (!hasUpdate) {
    sendJsonError(422, "missing_parameters", "Se requiere led_enabled o led_inverted.");
    return;
  }

  evaluateAndApplyLedFromSensor();

  sendCommonSecurityAndCorsHeaders();
  JSON_DOC_SMALL resp;
  resp["status"]       = "ok";
  resp["led_pin"]      = (int)ONBOARD_LED_PIN;
  resp["led_enabled"]  = g_ledEnabled;
  resp["led_inverted"] = g_ledInverted;
  resp["alert_level"]  = alertLevelToStr(g_currentAlert);
  resp["duty_255"]     = g_currentDuty;
  resp["duty_pct"]     = (g_currentDuty * 100) / 255;

  char output[256];
  serializeJson(resp, output, sizeof(output));
  server.send(200, "application/json", output);
}

static void handlePostPumpRelay() {
  const String& body = server.arg("plain");
  if (body.length() == 0 || body.length() > MAX_BODY_BYTES) {
    sendJsonError(400, "invalid_request", "Cuerpo inválido.");
    return;
  }

  JSON_DOC_LARGE doc;
  DeserializationError err = deserializeJson(doc, body);
  if (err || !doc.is<JsonObject>()) {
    sendJsonError(400, "invalid_json", "JSON malformado.");
    return;
  }

  const char* bodyToken = doc["auth_token"].is<const char*>() ? doc["auth_token"].as<const char*>() : nullptr;
  if (!isRequestAuthorized(bodyToken)) {
    sendJsonError(401, "unauthorized", "Operación de bomba no autorizada.");
    return;
  }

#if !PUMP_RELAY_PHYSICAL_ENABLED
  setPumpRelaySafeOff();
  sendJsonError(423, "relay_physically_disabled",
                "Accionamiento físico de bomba (GPIO 26) deshabilitado por seguridad hasta confirmar cableado y carga.");
#else
  setPumpRelaySafeOff();
  sendCommonSecurityAndCorsHeaders();
  server.send(200, "application/json", "{\\"status\\":\\"ok\\",\\"relay_state\\":false}");
#endif
}

static void handleNotFound() {
  if (server.method() == HTTP_OPTIONS) {
    handleOptionsPreflight();
    return;
  }
  sendJsonError(404, "not_found", "Ruta HTTP no encontrada.");
}

// =========================================================================
// 11. GESTIÓN WI-FI NO BLOQUEANTE (2.4 GHz STA + RESPALDO AP)
// =========================================================================
static void startFallbackAp() {
  if (g_apFallbackActive) return;

  WiFi.mode(WIFI_AP_STA);
  bool apOk = (strlen(WIFI_PASS_AP) >= 8)
    ? WiFi.softAP(WIFI_SSID_AP, WIFI_PASS_AP)
    : WiFi.softAP(WIFI_SSID_AP);

  if (apOk) {
    g_apFallbackActive = true;
    IPAddress apIp = WiFi.softAPIP();
    Serial.printf("[Wi-Fi] AP de respaldo activo: '%s' | IP AP: %u.%u.%u.%u\\n",
                  WIFI_SSID_AP, apIp[0], apIp[1], apIp[2], apIp[3]);
  }
}

static void initWifiNonBlocking() {
  WiFi.persistent(false);
  WiFi.disconnect(true);
  delay(100);
  WiFi.mode(WIFI_STA);
  WiFi.setSleep(false);
  WiFi.setAutoReconnect(true);

  Serial.printf("[Wi-Fi] Conectando a red 2.4 GHz: %s\\n", WIFI_SSID_STA);
  WiFi.begin(WIFI_SSID_STA, WIFI_PASS_STA);

  uint32_t startMs = millis();
  while (WiFi.status() != WL_CONNECTED && (uint32_t)(millis() - startMs) < WIFI_CONNECT_BOOT_MS) {
    delay(200);
    Serial.print(".");
    yield();
  }
  Serial.println();

  g_lastWifiStatus  = WiFi.status();
  g_lastWifiCheckMs = millis();

  if (g_lastWifiStatus == WL_CONNECTED) {
    IPAddress ip = WiFi.localIP();
    Serial.printf("[Wi-Fi] Conectado. IP real ESP32: %u.%u.%u.%u | RSSI: %d dBm\\n",
                  ip[0], ip[1], ip[2], ip[3], WiFi.RSSI());
  } else {
    Serial.println("[Wi-Fi] No se conecto a '" WIFI_SSID_STA "' (verifica que este en 2.4 GHz y clave correcta). Activando AP de respaldo.");
    startFallbackAp();
  }
}

static void maintainWifiConnection() {
  uint32_t now = millis();
  if ((uint32_t)(now - g_lastWifiCheckMs) < WIFI_RECONNECT_MS) {
    return;
  }
  g_lastWifiCheckMs = now;

  wl_status_t st = WiFi.status();
  if (st == WL_CONNECTED) {
    if (g_lastWifiStatus != WL_CONNECTED) {
      IPAddress ip = WiFi.localIP();
      Serial.printf("[Wi-Fi] Reconectado a STA. IP real: %u.%u.%u.%u\\n", ip[0], ip[1], ip[2], ip[3]);
      if (g_apFallbackActive) {
        WiFi.softAPdisconnect(true);
        WiFi.mode(WIFI_STA);
        g_apFallbackActive = false;
      }
    }
    g_lastWifiStatus = st;
    return;
  }

  g_lastWifiStatus = st;
  startFallbackAp();
  if (st != WL_IDLE_STATUS) {
    WiFi.disconnect(false);
    delay(50);
    WiFi.begin(WIFI_SSID_STA, WIFI_PASS_STA);
  }
}

// =========================================================================
// 12. SETUP Y LOOP PRINCIPAL
// =========================================================================
void setup() {
  // 1. Mantener relé GPIO 26 físicamente apagado desde el arranque
  digitalWrite(PUMP_RELAY_PIN, RELAY_OFF_LEVEL);
  pinMode(PUMP_RELAY_PIN, OUTPUT);
  setPumpRelaySafeOff();

  // 2. Configurar pines del sensor ultrasónico HC-SR04
  pinMode(HCSR04_TRIG_PIN, OUTPUT);
  digitalWrite(HCSR04_TRIG_PIN, LOW);
  pinMode(HCSR04_ECHO_PIN, INPUT);

  Serial.begin(115200);
  delay(100);
  Serial.println("\\n==================================================");
  Serial.println("  WaterTankMonitor - ESP32 Dev Module (HC-SR04)   ");
  Serial.println("  Sensor Real GPIO 18/19 | LED PWM GPIO 2         ");
  Serial.println("==================================================");

  // 3. Cargar calibración persistente desde memoria NVS
  loadCalibrationFromNvs();
  Serial.printf("[CAL] Estado inicial: %s\\n", g_calibrated ? "CALIBRADO" : "SIN CALIBRAR");

  // 4. Configurar PWM real del LED integrado e iniciar apagado
  initLedPwm();
  evaluateAndApplyLedFromSensor();

  if (!isTokenConfigured()) {
    Serial.println("[SEGURIDAD] AVISO: Reemplaza API_AUTH_TOKEN antes de desplegar.");
  }

  // 5. Conectar Wi-Fi 2.4 GHz
  initWifiNonBlocking();

  // 6. Registrar cabeceras HTTP y rutas REST
  server.collectHeaders(COLLECTED_HEADERS, sizeof(COLLECTED_HEADERS) / sizeof(COLLECTED_HEADERS[0]));

  server.on("/",                HTTP_GET,     handleRootPage);
  server.on("/health",          HTTP_GET,     handleHealthCheck);
  server.on("/health",          HTTP_OPTIONS, handleOptionsPreflight);
  server.on("/api/sensor",      HTTP_GET,     handleGetSensor);
  server.on("/api/sensor",      HTTP_OPTIONS, handleOptionsPreflight);
  server.on("/api/calibration", HTTP_GET,     handleGetCalibration);
  server.on("/api/calibration", HTTP_POST,    handlePostCalibration);
  server.on("/api/calibration", HTTP_OPTIONS, handleOptionsPreflight);
  server.on("/api/led",         HTTP_GET,     handleGetLedState);
  server.on("/api/led",         HTTP_POST,    handlePostAlertLed);
  server.on("/api/led",         HTTP_OPTIONS, handleOptionsPreflight);
  server.on("/api/relay",       HTTP_POST,    handlePostPumpRelay);
  server.on("/api/relay",       HTTP_OPTIONS, handleOptionsPreflight);
  server.onNotFound(handleNotFound);

  server.begin();
  Serial.printf("[HTTP] Servidor REST activo en puerto %u\\n", HTTP_SERVER_PORT);

  // 7. Primera lectura real al iniciar
  sampleHcSr04AndUpdateState();
  g_lastSampleCycleMs = millis();
}

void loop() {
  server.handleClient();
  pollSensorPeriodically();
  maintainWifiConnection();
}
`;

export const Esp32CodeModal: React.FC<Esp32CodeModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'code' | 'wiring' | 'guide'>('code');

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(ESP32_SKETCH_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadTextFile = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownload = () => downloadTextFile(ESP32_SKETCH_CODE, 'WaterTankMonitor_LED.ino');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl max-h-[92vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/95">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-md shadow-amber-500/20">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-base flex items-center gap-2 text-white">
                Código ESP32 (Arduino IDE)
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 font-mono">
                  HC-SR04 Real • Sin Simulación
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Firmware C++ completo para ESP32 Dev Module • HC-SR04 (GPIO 18/19), NVS & LED PWM (GPIO 2)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation & Action Buttons */}
        <div className="px-6 py-2.5 border-b border-slate-800 bg-slate-950/60 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('code')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all cursor-pointer ${
                activeTab === 'code'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              1. Código .ino Completo
            </button>
            <button
              onClick={() => setActiveTab('wiring')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all cursor-pointer ${
                activeTab === 'wiring'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              2. Conexión Física HC-SR04
            </button>
            <button
              onClick={() => setActiveTab('guide')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all cursor-pointer ${
                activeTab === 'guide'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              3. Guía de Carga (Arduino IDE)
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium cursor-pointer transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? '¡Copiado!' : 'Copiar todo el código'}</span>
            </button>

            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-xs cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar .ino</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 text-sm">
          {activeTab === 'code' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>Sketch único todo-en-uno: <code className="text-amber-400 font-mono">WaterTankMonitor_LED.ino</code></span>
                <span className="font-mono text-slate-500">Arduino C++ • Sin archivos externos requeridos</span>
              </div>

              <div className="relative rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden shadow-inner">
                <pre className="p-4 font-mono text-xs text-amber-200/90 leading-relaxed overflow-x-auto max-h-[58vh]">
                  {ESP32_SKETCH_CODE}
                </pre>
              </div>
            </div>
          )}

          {activeTab === 'wiring' && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center gap-2 text-white font-bold text-sm">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span>Conexión Confirmada: HC-SR04 + LED Integrado ESP32</span>
                </div>
                <p className="text-slate-300 text-xs leading-relaxed">
                  <strong>Protección eléctrica obligatoria:</strong> El pin ECHO del HC-SR04 entrega 5V, mientras que los GPIO del ESP32 trabajan a 3.3V. Conecta un divisor resistivo (por ejemplo 1 kΩ entre ECHO y GPIO 19, y 2 kΩ entre GPIO 19 y GND) para proteger tu placa.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-xs font-bold text-sky-400 uppercase tracking-wider mb-2">
                      Sensor Ultrasónico HC-SR04
                    </div>
                    <ul className="text-xs space-y-2 text-slate-300">
                      <li><strong>VCC:</strong> Pin 5V / VIN del ESP32</li>
                      <li><strong>GND:</strong> GND común del ESP32</li>
                      <li><strong>TRIG:</strong> <span className="font-mono text-amber-300 font-bold">GPIO 18</span></li>
                      <li><strong>ECHO:</strong> <span className="font-mono text-amber-300 font-bold">GPIO 19</span> (con divisor 5V → 3.3V)</li>
                    </ul>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-2">
                      LED Integrado (GPIO 2) y Relé (GPIO 26)
                    </div>
                    <ul className="text-xs space-y-2 text-slate-300">
                      <li><strong>GPIO 2 (LED PWM):</strong> Se actualiza automáticamente según lectura real calibrada (0% / 30% / 100%).</li>
                      <li><strong>Sin calibración o fallo HC-SR04:</strong> LED permanece apagado (0%).</li>
                      <li><strong>GPIO 26 (Relé):</strong> Bloqueado físicamente OFF por seguridad.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'guide' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
                <div className="flex items-center gap-2 text-white font-bold text-sm">
                  <Terminal className="w-4 h-4 text-emerald-400" />
                  <span>Pasos para Cargar el Sketch en Arduino IDE</span>
                </div>

                <div className="space-y-3 text-xs text-slate-300">
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-bold flex items-center justify-center shrink-0 text-xs">1</span>
                    <div>
                      <strong className="text-white block mb-0.5">Instalar librería ArduinoJson</strong>
                      En Arduino IDE ve a <strong>Herramientas &gt; Administrar Bibliotecas</strong>, busca <strong>ArduinoJson</strong> e instala la versión 6 o 7. (<code className="text-amber-300">Preferences.h</code>, <code className="text-amber-300">WiFi.h</code> y <code className="text-amber-300">WebServer.h</code> ya vienen integradas en el core ESP32).
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-bold flex items-center justify-center shrink-0 text-xs">2</span>
                    <div>
                      <strong className="text-white block mb-0.5">Configurar red 2.4 GHz y Token</strong>
                      Reemplaza <code className="text-amber-400 font-mono">WIFI_SSID_STA</code>, <code className="text-amber-400 font-mono">WIFI_PASS_STA</code> y <code className="text-amber-400 font-mono">API_AUTH_TOKEN</code> al inicio del archivo <code className="text-amber-400 font-mono">.ino</code>.
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-bold flex items-center justify-center shrink-0 text-xs">3</span>
                    <div>
                      <strong className="text-white block mb-0.5">Subir al ESP32 Dev Module y calibrar</strong>
                      Selecciona <strong>ESP32 Dev Module</strong>, sube el sketch, copia la IP del Monitor Serie en <strong>Ajustes</strong> de WaterTankMonitor y guarda tus distancias reales de estanque vacío y lleno.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            <span>Exclusivo para el desarrollador. No se incluye en el menú de usuario de la app móvil.</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium cursor-pointer transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
