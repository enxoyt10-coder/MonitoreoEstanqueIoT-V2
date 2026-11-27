import { SensorHardwareStatus, TankLevelStatus } from '../types';

export const MIN_VALID_HCSR04_CM = 2.0;
export const MAX_VALID_HCSR04_CM = 400.0;
export const MAX_CALIBRATION_CM = 600.0;
export const MIN_CALIBRATION_SPAN_CM = 5.0;

export interface CalibrationValidationResult {
  valid: boolean;
  error?: string;
}

export interface ParsedEsp32SensorData {
  device: string;
  sensorType: string;
  sensorStatus: SensorHardwareStatus;
  valid: boolean;
  calibrated: boolean;
  distanceCm: number | null;
  emptyDistanceCm: number | null;
  fullDistanceCm: number | null;
  waterLevelPercent: number | null;
  alertLevel: TankLevelStatus | null;
  ledPin: number;
  ledEnabled: boolean;
  ledInverted: boolean;
  duty255: number;
  dutyPct: number;
  relayPin: number;
  relayState: boolean;
  relayPhysicalEnabled: boolean;
  readingAgeMs: number | null;
  wifiConnected: boolean;
  apActive: boolean;
  ip: string | null;
  rssi: number | null;
  uptimeMs: number | null;
}

export type ParseSensorPayloadResult =
  | { ok: true; data: ParsedEsp32SensorData }
  | { ok: false; error: string };

/**
 * Valida distancias de calibración para un sensor ultrasónico superior HC-SR04.
 * emptyDistanceCm: distancia desde el sensor al fondo vacío.
 * fullDistanceCm: distancia desde el sensor al nivel 100% lleno.
 */
export function validateCalibration(
  emptyDistanceCm: number | null | undefined,
  fullDistanceCm: number | null | undefined
): CalibrationValidationResult {
  if (
    typeof emptyDistanceCm !== 'number' ||
    typeof fullDistanceCm !== 'number' ||
    !Number.isFinite(emptyDistanceCm) ||
    !Number.isFinite(fullDistanceCm)
  ) {
    return {
      valid: false,
      error: 'Las distancias de calibración deben ser valores numéricos válidos.',
    };
  }

  if (emptyDistanceCm <= 0 || fullDistanceCm <= 0) {
    return {
      valid: false,
      error: 'Ambas distancias deben ser mayores que 0 cm.',
    };
  }

  if (emptyDistanceCm > MAX_CALIBRATION_CM || fullDistanceCm > MAX_CALIBRATION_CM) {
    return {
      valid: false,
      error: `Las distancias de calibración no pueden superar ${MAX_CALIBRATION_CM} cm.`,
    };
  }

  if (emptyDistanceCm <= fullDistanceCm) {
    return {
      valid: false,
      error: 'La distancia con estanque vacío debe ser mayor que la distancia con estanque lleno.',
    };
  }

  if (emptyDistanceCm - fullDistanceCm < MIN_CALIBRATION_SPAN_CM) {
    return {
      valid: false,
      error: `La diferencia entre vacío y lleno debe ser de al menos ${MIN_CALIBRATION_SPAN_CM} cm.`,
    };
  }

  return { valid: true };
}

/**
 * Calcula porcentaje real [0..100] con 1 decimal a partir de distancia medida y calibración válida.
 */
export function calculateWaterLevelPercent(
  distanceCm: number | null | undefined,
  emptyDistanceCm: number | null | undefined,
  fullDistanceCm: number | null | undefined
): number | null {
  if (typeof distanceCm !== 'number' || !Number.isFinite(distanceCm) || distanceCm < 0) {
    return null;
  }

  const calCheck = validateCalibration(emptyDistanceCm, fullDistanceCm);
  if (!calCheck.valid) {
    return null;
  }

  const empty = emptyDistanceCm as number;
  const full = fullDistanceCm as number;
  const span = empty - full;
  if (span <= 0) return null;

  const rawPct = ((empty - distanceCm) / span) * 100;
  const clamped = Math.max(0, Math.min(100, rawPct));
  return Math.round(clamped * 10) / 10;
}

/**
 * Clasifica el estado del nivel de agua de forma continua sin huecos decimales.
 * Normal: > 40% | Advertencia: > 18% y <= 40% | Crítico: <= 18%
 */
export function classifyWaterAlert(
  levelPercent: number | null | undefined,
  minAllowedPercent: number = 18,
  mediumLevelPercent: number = 40
): TankLevelStatus | null {
  if (typeof levelPercent !== 'number' || !Number.isFinite(levelPercent)) {
    return null;
  }
  if (levelPercent <= minAllowedPercent) return 'critical';
  if (levelPercent <= mediumLevelPercent) return 'medium';
  return 'normal';
}

/**
 * Calcula litros reales únicamente cuando existe porcentaje calibrado y capacidad explícita (>0).
 */
export function calculateLitersFromPercent(
  levelPercent: number | null | undefined,
  capacityLiters: number | null | undefined
): number | null {
  if (
    typeof levelPercent !== 'number' ||
    !Number.isFinite(levelPercent) ||
    typeof capacityLiters !== 'number' ||
    !Number.isFinite(capacityLiters) ||
    capacityLiters <= 0
  ) {
    return null;
  }
  return Math.round((levelPercent / 100) * capacityLiters);
}

/**
 * Calcula la columna de agua sobre el fondo (cm) cuando hay lectura válida y distancia de vacío calibrada.
 */
export function calculateWaterColumnCm(
  distanceCm: number | null | undefined,
  emptyDistanceCm: number | null | undefined
): number | null {
  if (
    typeof distanceCm !== 'number' ||
    !Number.isFinite(distanceCm) ||
    typeof emptyDistanceCm !== 'number' ||
    !Number.isFinite(emptyDistanceCm) ||
    emptyDistanceCm <= 0
  ) {
    return null;
  }
  return Math.max(0, Math.round((emptyDistanceCm - distanceCm) * 10) / 10);
}

/**
 * Valida y parsea la respuesta JSON de GET /api/sensor del ESP32 sin inventar valores.
 */
export function parseEsp32SensorPayload(raw: unknown): ParseSensorPayloadResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'La respuesta del ESP32 no es un objeto JSON válido.' };
  }

  const obj = raw as Record<string, unknown>;

  if (obj.status === 'error') {
    return {
      ok: false,
      error: typeof obj.detail === 'string' ? obj.detail : 'El ESP32 reportó un error en la lectura.',
    };
  }

  if (typeof obj.valid !== 'boolean' || typeof obj.calibrated !== 'boolean') {
    return {
      ok: false,
      error: 'Payload JSON incompleto: faltan campos obligatorios valid/calibrated.',
    };
  }

  const rawStatus = obj.sensor_status;
  let sensorStatus: SensorHardwareStatus;
  if (
    rawStatus === 'ok' ||
    rawStatus === 'uncalibrated' ||
    rawStatus === 'no_response' ||
    rawStatus === 'invalid'
  ) {
    sensorStatus = rawStatus;
  } else {
    return {
      ok: false,
      error: 'Payload JSON inválido: sensor_status desconocido.',
    };
  }

  let valid = obj.valid;
  let distanceCm: number | null = null;
  if (obj.distance_cm !== null && obj.distance_cm !== undefined) {
    if (typeof obj.distance_cm !== 'number' || !Number.isFinite(obj.distance_cm)) {
      return { ok: false, error: 'Campo distance_cm inválido en respuesta del ESP32.' };
    }
    if (obj.distance_cm < MIN_VALID_HCSR04_CM || obj.distance_cm > MAX_VALID_HCSR04_CM) {
      valid = false;
      sensorStatus = 'invalid';
      distanceCm = null;
    } else {
      distanceCm = Math.round(obj.distance_cm * 10) / 10;
    }
  } else if (valid) {
    valid = false;
    sensorStatus = 'invalid';
  }

  const emptyDistanceCm =
    typeof obj.empty_distance_cm === 'number' && Number.isFinite(obj.empty_distance_cm)
      ? obj.empty_distance_cm
      : null;
  const fullDistanceCm =
    typeof obj.full_distance_cm === 'number' && Number.isFinite(obj.full_distance_cm)
      ? obj.full_distance_cm
      : null;

  const calCheck = validateCalibration(emptyDistanceCm, fullDistanceCm);
  const calibrated = obj.calibrated && calCheck.valid;

  let waterLevelPercent: number | null = null;
  if (valid && calibrated && distanceCm !== null) {
    if (typeof obj.water_level_pct === 'number' && Number.isFinite(obj.water_level_pct)) {
      waterLevelPercent = Math.max(0, Math.min(100, Math.round(obj.water_level_pct * 10) / 10));
    } else {
      waterLevelPercent = calculateWaterLevelPercent(distanceCm, emptyDistanceCm, fullDistanceCm);
    }
  } else if (valid && !calibrated) {
    sensorStatus = 'uncalibrated';
  }

  const alertLevel: TankLevelStatus | null =
    waterLevelPercent !== null
      ? obj.alert_level === 'critical' || obj.alert_level === 'medium' || obj.alert_level === 'normal'
        ? obj.alert_level
        : classifyWaterAlert(waterLevelPercent)
      : null;

  const dutyPct =
    typeof obj.duty_pct === 'number' && Number.isFinite(obj.duty_pct)
      ? Math.max(0, Math.min(100, Math.round(obj.duty_pct)))
      : 0;

  return {
    ok: true,
    data: {
      device: typeof obj.device === 'string' ? obj.device : 'ESP32-NODE-01',
      sensorType: typeof obj.sensor_type === 'string' ? obj.sensor_type : 'HC-SR04',
      sensorStatus,
      valid,
      calibrated,
      distanceCm,
      emptyDistanceCm: calibrated ? emptyDistanceCm : null,
      fullDistanceCm: calibrated ? fullDistanceCm : null,
      waterLevelPercent,
      alertLevel,
      ledPin: typeof obj.led_pin === 'number' ? obj.led_pin : 2,
      ledEnabled: typeof obj.led_enabled === 'boolean' ? obj.led_enabled : true,
      ledInverted: typeof obj.led_inverted === 'boolean' ? obj.led_inverted : false,
      duty255: typeof obj.duty_255 === 'number' ? obj.duty_255 : 0,
      dutyPct,
      relayPin: typeof obj.relay_pin === 'number' ? obj.relay_pin : 26,
      relayState: Boolean(obj.relay_state),
      relayPhysicalEnabled: Boolean(obj.relay_physical_enabled),
      readingAgeMs:
        typeof obj.reading_age_ms === 'number' && Number.isFinite(obj.reading_age_ms)
          ? obj.reading_age_ms
          : null,
      wifiConnected: Boolean(obj.wifi_connected),
      apActive: Boolean(obj.ap_active),
      ip: typeof obj.ip === 'string' ? obj.ip : null,
      rssi: typeof obj.rssi === 'number' && Number.isFinite(obj.rssi) ? obj.rssi : null,
      uptimeMs: typeof obj.uptime_ms === 'number' && Number.isFinite(obj.uptime_ms) ? obj.uptime_ms : null,
    },
  };
}
