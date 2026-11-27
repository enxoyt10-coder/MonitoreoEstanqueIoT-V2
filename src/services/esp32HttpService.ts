/**
 * Servicio HTTP REST real hacia el microcontrolador ESP32.
 * - En APK Android nativa (Capacitor), utiliza CapacitorHttp.request() para peticiones
 *   HTTP locales directas por red Wi-Fi sin bloqueos Mixed Content/CORS del WebView.
 * - En navegador web estándar, utiliza fetch() con AbortController y timeout explícito.
 */

import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { Esp32ConnectionStatus } from '../types';
import {
  ParsedEsp32SensorData,
  parseEsp32SensorPayload,
  validateCalibration,
} from './sensorCalculations';

export interface HttpTransportRequest {
  url: string;
  method: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: string;
  timeoutMs: number;
  signal?: AbortSignal;
}

export interface HttpTransportResponse {
  ok: boolean;
  status: number;
  data: unknown;
}

export type HttpTransportFn = (req: HttpTransportRequest) => Promise<HttpTransportResponse>;

export interface FetchSensorResult {
  success: boolean;
  connectionStatus: Esp32ConnectionStatus;
  latencyMs: number | null;
  errorMessage: string | null;
  data: ParsedEsp32SensorData | null;
}

export interface CalibrationCommandResult {
  success: boolean;
  connectionStatus: Esp32ConnectionStatus;
  message: string;
  data?: ParsedEsp32SensorData | null;
}

export interface Esp32HealthResult {
  reachable: boolean;
  connectionStatus: Esp32ConnectionStatus;
  message: string;
  data?: ParsedEsp32SensorData | null;
}

export function isValidIpv4(ip: string): boolean {
  const clean = cleanHost(ip);
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(clean)) return false;
  return clean.split('.').every((octet) => {
    const n = Number(octet);
    return Number.isInteger(n) && n >= 0 && n <= 255;
  });
}

function cleanHost(esp32Ip: string): string {
  return esp32Ip.trim().replace(/^https?:\/\//i, '').replace(/\/$/, '');
}

function isHttpsOrigin(): boolean {
  return typeof window !== 'undefined' && window.location?.protocol === 'https:';
}

function buildAuthHeaders(authToken?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const trimmed = authToken?.trim();
  if (trimmed) {
    headers['X-API-Key'] = trimmed;
  }
  return headers;
}

export const defaultHttpTransport: HttpTransportFn = async (req) => {
  const isNative = Capacitor.isNativePlatform();

  if (isNative) {
    let payloadData: unknown = undefined;
    if (req.body) {
      try {
        payloadData = JSON.parse(req.body);
      } catch {
        payloadData = req.body;
      }
    }

    const res = await CapacitorHttp.request({
      url: req.url,
      method: req.method,
      headers: req.headers,
      data: payloadData,
      connectTimeout: req.timeoutMs,
      readTimeout: req.timeoutMs,
    });

    let parsed: unknown = res.data;
    if (typeof res.data === 'string') {
      try {
        parsed = JSON.parse(res.data);
      } catch {
        parsed = null;
      }
    }

    return {
      ok: res.status >= 200 && res.status < 300,
      status: res.status,
      data: parsed,
    };
  }

  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  if (req.signal) {
    if (req.signal.aborted) {
      controller.abort();
    } else {
      req.signal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timeoutId = setTimeout(() => controller.abort(), req.timeoutMs);

  try {
    const response = await fetch(req.url, {
      method: req.method,
      headers: req.headers,
      body: req.body,
      signal: controller.signal,
      mode: 'cors',
    });

    let parsed: unknown = null;
    try {
      parsed = await response.json();
    } catch {
      parsed = null;
    }

    return {
      ok: response.ok,
      status: response.status,
      data: parsed,
    };
  } finally {
    clearTimeout(timeoutId);
    if (req.signal) {
      req.signal.removeEventListener('abort', onExternalAbort);
    }
  }
};

function classifyTransportError(
  err: unknown,
  cleanIp: string,
  port: number,
  timeoutMs: number
): { status: Esp32ConnectionStatus; message: string } {
  const errName = (err as { name?: string })?.name;
  const errMsg = String((err as { message?: string })?.message || '').toLowerCase();
  const isTimeout = errName === 'AbortError' || errMsg.includes('timeout') || errMsg.includes('timed out');

  if (isTimeout) {
    return {
      status: 'timeout',
      message: `Tiempo de espera agotado (${timeoutMs} ms) conectando a ${cleanIp}:${port}.`,
    };
  }

  const httpsHint =
    !Capacitor.isNativePlatform() && isHttpsOrigin()
      ? ' En navegador HTTPS (AI Studio), Chrome bloquea HTTP local (Mixed Content). Usa la APK Android o habilita "Contenido no seguro".'
      : '';

  return {
    status: 'disconnected',
    message: `No se pudo conectar con http://${cleanIp}:${port}.${httpsHint}`,
  };
}

/**
 * Consulta la lectura real más reciente del sensor HC-SR04 mediante GET /api/sensor.
 */
export async function fetchEsp32Sensor(
  esp32Ip: string,
  esp32Port: number,
  timeoutMs: number = 2400,
  signal?: AbortSignal,
  transport: HttpTransportFn = defaultHttpTransport
): Promise<FetchSensorResult> {
  const cleanIp = cleanHost(esp32Ip);
  if (!cleanIp || !isValidIpv4(cleanIp)) {
    return {
      success: false,
      connectionStatus: 'disconnected',
      latencyMs: null,
      errorMessage: 'Configura la dirección IPv4 real de tu ESP32 en Ajustes.',
      data: null,
    };
  }

  const startedAt = Date.now();
  const targetUrl = `http://${cleanIp}:${esp32Port}/api/sensor`;

  try {
    const res = await transport({
      url: targetUrl,
      method: 'GET',
      timeoutMs,
      signal,
    });
    const latencyMs = Date.now() - startedAt;

    if (res.status === 401) {
      return {
        success: false,
        connectionStatus: 'unauthorized',
        latencyMs,
        errorMessage: 'ESP32 rechazó la petición (HTTP 401).',
        data: null,
      };
    }

    if (!res.ok) {
      return {
        success: false,
        connectionStatus: 'http_error',
        latencyMs,
        errorMessage: `ESP32 respondió con error HTTP ${res.status}.`,
        data: null,
      };
    }

    const parsed = parseEsp32SensorPayload(res.data);
    if (!parsed.ok) {
      return {
        success: false,
        connectionStatus: 'http_error',
        latencyMs,
        errorMessage: parsed.error,
        data: null,
      };
    }

    return {
      success: true,
      connectionStatus: 'connected',
      latencyMs,
      errorMessage: null,
      data: parsed.data,
    };
  } catch (err) {
    if (signal?.aborted) {
      return {
        success: false,
        connectionStatus: 'disconnected',
        latencyMs: null,
        errorMessage: 'Solicitud cancelada por nueva consulta.',
        data: null,
      };
    }
    const classified = classifyTransportError(err, cleanIp, esp32Port, timeoutMs);
    return {
      success: false,
      connectionStatus: classified.status,
      latencyMs: null,
      errorMessage: classified.message,
      data: null,
    };
  }
}

/**
 * Envía y persiste la calibración real del estanque en el ESP32 (POST /api/calibration).
 */
export async function postEsp32Calibration(
  params: {
    esp32Ip: string;
    esp32Port: number;
    authToken?: string;
    emptyDistanceCm: number;
    fullDistanceCm: number;
  },
  timeoutMs: number = 2500,
  transport: HttpTransportFn = defaultHttpTransport
): Promise<CalibrationCommandResult> {
  const cleanIp = cleanHost(params.esp32Ip);
  if (!cleanIp || !isValidIpv4(cleanIp)) {
    return {
      success: false,
      connectionStatus: 'disconnected',
      message: 'Dirección IP del ESP32 no configurada o inválida.',
    };
  }

  const calCheck = validateCalibration(params.emptyDistanceCm, params.fullDistanceCm);
  if (!calCheck.valid) {
    return {
      success: false,
      connectionStatus: 'http_error',
      message: calCheck.error || 'Valores de calibración inválidos.',
    };
  }

  if (!params.authToken?.trim()) {
    return {
      success: false,
      connectionStatus: 'unauthorized',
      message: 'Ingresa el Token API (X-API-Key) del ESP32 en Ajustes antes de guardar calibración.',
    };
  }

  const targetUrl = `http://${cleanIp}:${params.esp32Port}/api/calibration`;

  try {
    const res = await transport({
      url: targetUrl,
      method: 'POST',
      headers: buildAuthHeaders(params.authToken),
      body: JSON.stringify({
        empty_distance_cm: params.emptyDistanceCm,
        full_distance_cm: params.fullDistanceCm,
        auth_token: params.authToken.trim(),
      }),
      timeoutMs,
    });

    if (res.status === 401) {
      return {
        success: false,
        connectionStatus: 'unauthorized',
        message: 'Token rechazado por el ESP32 (HTTP 401). Verifica API_AUTH_TOKEN.',
      };
    }

    if (!res.ok) {
      const detail =
        res.data && typeof res.data === 'object' && 'detail' in res.data
          ? String((res.data as { detail?: unknown }).detail)
          : `Error HTTP ${res.status}`;
      return {
        success: false,
        connectionStatus: 'http_error',
        message: `ESP32 rechazó la calibración: ${detail}`,
      };
    }

    const parsed = parseEsp32SensorPayload(res.data);
    return {
      success: true,
      connectionStatus: 'connected',
      message: `Calibración persistida en ESP32 (vacío: ${params.emptyDistanceCm} cm, lleno: ${params.fullDistanceCm} cm).`,
      data: parsed.ok ? parsed.data : null,
    };
  } catch (err) {
    const classified = classifyTransportError(err, cleanIp, params.esp32Port, timeoutMs);
    return {
      success: false,
      connectionStatus: classified.status,
      message: classified.message,
    };
  }
}

/**
 * Configura habilitación o polaridad del LED integrado en el ESP32 (sin enviar porcentajes simulados).
 */
export async function postEsp32LedConfig(
  params: {
    esp32Ip: string;
    esp32Port: number;
    authToken?: string;
    ledEnabled: boolean;
    ledInverted?: boolean;
  },
  timeoutMs: number = 2200,
  transport: HttpTransportFn = defaultHttpTransport
): Promise<{ success: boolean; status: Esp32ConnectionStatus; message: string }> {
  const cleanIp = cleanHost(params.esp32Ip);
  if (!cleanIp || !isValidIpv4(cleanIp)) {
    return {
      success: false,
      status: 'disconnected',
      message: 'IP de ESP32 no configurada.',
    };
  }

  if (!params.authToken?.trim()) {
    return {
      success: false,
      status: 'unauthorized',
      message: 'Configura el Token API del ESP32 para cambiar ajustes del LED.',
    };
  }

  try {
    const res = await transport({
      url: `http://${cleanIp}:${params.esp32Port}/api/led`,
      method: 'POST',
      headers: buildAuthHeaders(params.authToken),
      body: JSON.stringify({
        auth_token: params.authToken.trim(),
        params: {
          led_enabled: params.ledEnabled,
          ...(typeof params.ledInverted === 'boolean' ? { led_inverted: params.ledInverted } : {}),
        },
      }),
      timeoutMs,
    });

    if (res.status === 401) {
      return {
        success: false,
        status: 'unauthorized',
        message: 'Token HTTP rechazado (401).',
      };
    }

    if (!res.ok) {
      return {
        success: false,
        status: 'http_error',
        message: `ESP32 respondió HTTP ${res.status} al configurar LED.`,
      };
    }

    return {
      success: true,
      status: 'connected',
      message: params.ledEnabled
        ? 'LED integrado habilitado (controlado automáticamente por HC-SR04).'
        : 'LED integrado deshabilitado.',
    };
  } catch (err) {
    const classified = classifyTransportError(err, cleanIp, params.esp32Port, timeoutMs);
    return {
      success: false,
      status: classified.status,
      message: classified.message,
    };
  }
}

export async function pingEsp32Detailed(
  esp32Ip: string,
  esp32Port: number,
  timeoutMs: number = 2200,
  transport: HttpTransportFn = defaultHttpTransport
): Promise<Esp32HealthResult> {
  const res = await fetchEsp32Sensor(esp32Ip, esp32Port, timeoutMs, undefined, transport);
  if (!res.success || !res.data) {
    return {
      reachable: false,
      connectionStatus: res.connectionStatus,
      message: res.errorMessage || 'No se pudo alcanzar el ESP32.',
      data: null,
    };
  }

  const d = res.data;
  const distText = d.distanceCm !== null ? `${d.distanceCm} cm` : 'SIN LECTURA';
  const pctText = d.waterLevelPercent !== null ? `${d.waterLevelPercent}%` : 'SIN CALIBRAR';
  return {
    reachable: true,
    connectionStatus: 'connected',
    message: `ESP32 en línea (${res.latencyMs ?? 0} ms) • Sensor: ${d.sensorStatus.toUpperCase()} • Dist: ${distText} • Nivel: ${pctText}`,
    data: d,
  };
}
