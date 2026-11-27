export type ScreenType =
  | 'splash'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'pump_control'
  | 'alerts'
  | 'history'
  | 'settings'
  | 'profile';

export type TankLevelStatus = 'normal' | 'medium' | 'critical';

export type ConnectionState = 'connected' | 'connecting' | 'reconnecting' | 'disconnected';

export type Esp32ConnectionStatus =
  | 'connected'
  | 'connecting'
  | 'disconnected'
  | 'timeout'
  | 'unauthorized'
  | 'http_error';

export type SensorHardwareStatus =
  | 'ok'
  | 'uncalibrated'
  | 'no_response'
  | 'invalid'
  | 'disconnected';

export type CommChannel = 'wifi_local';

export type LedAlertMode = 'variable_intensity';

export type LedPhysicalState = 'off' | 'dim' | 'on';

export interface UserProfile {
  name: string;
  email: string;
  avatarUrl: string;
  registeredDate: string;
  role: string;
  phone: string;
  encryptedToken?: string;
  lastLoginTimestamp?: string;
}

export interface TankConfig {
  tankName: string;
  capacityLiters: number | null; // Opcional: solo se calculan litros si el usuario lo configura
  emptyDistanceCm: number | null; // Distancia desde sensor HC-SR04 superior hasta fondo vacío
  fullDistanceCm: number | null; // Distancia desde sensor HC-SR04 superior hasta nivel 100% lleno
  minAllowedLevelPercent: number; // Umbral crítico (<= 18%)
  mediumLevelPercent: number; // Umbral de advertencia (<= 40%)
  notificationsEnabled: boolean;
  soundAlertsEnabled: boolean;
  darkMode: boolean;
  esp32Ip: string;
  esp32Port: number;
  pollIntervalSec: number;
  ledAlertEnabled: boolean;
  ledGpioPin: number;
  esp32AuthToken?: string;
}

export interface AlertItem {
  id: string;
  title: string;
  description: string;
  type: 'critical' | 'warning' | 'info';
  timestamp: string;
  timeFormatted: string;
  dateFormatted: string;
  read: boolean;
  code:
    | 'DRY_RUN_PREVENTED'
    | 'LEVEL_CRITICAL'
    | 'LEVEL_MEDIUM'
    | 'SENSOR_DISCONNECTED'
    | 'WIFI_LOST'
    | 'SYSTEM_RESTORED'
    | 'UNCALIBRATED'
    | 'PUMP_LOCKED';
  prioridad?: 'alta' | 'media' | 'baja';
}

export interface HistoryRecord {
  id: string;
  timestamp: string;
  dateFormatted: string;
  timeFormatted: string;
  levelPercent: number | null;
  distanceCm?: number | null;
  liters: number | null;
  pumpState: 'ON' | 'OFF';
  status: TankLevelStatus | 'uncalibrated' | 'unknown';
  usuario?: string;
  correo?: string;
  accion?: string;
  modo?: 'manual' | 'automatico';
  motivo?: string;
  nivel?: string;
  source?: 'esp32-hc-sr04' | 'legacy';
}

export interface AuditHistoryEvent {
  id?: string;
  usuario: string;
  correo: string;
  accion: string;
  modo: 'manual' | 'automatico';
  fecha: string;
  hora: string;
  estado: 'ON' | 'OFF';
  motivo?: string;
  nivel?: string;
  distanciaCm?: number | null;
  estadoSensor?: string;
  fuente?: 'esp32-hc-sr04' | 'legacy';
  timestamp?: number;
}

export interface FirebaseAlertEvent {
  id?: string;
  tipo: string;
  mensaje: string;
  fecha: string;
  hora: string;
  prioridad: 'alta' | 'media' | 'baja';
  fuente?: 'esp32-hc-sr04' | 'legacy';
  timestamp?: number;
}

export interface BombaRtdbData {
  estado: boolean | 'ON' | 'OFF';
  ultimaActualizacion: string;
  habilitadaFisicamente?: boolean;
}

export interface UsuarioRtdbData {
  nombre: string;
  correo: string;
  ultimoAcceso?: string;
}

export interface IoTTelemetry {
  waterLevelPercent: number | null;
  distanceCm: number | null;
  waterColumnCm: number | null;
  liters: number | null;
  calibrated: boolean;
  emptyDistanceCm: number | null;
  fullDistanceCm: number | null;
  sensorStatus: SensorHardwareStatus;
  esp32Status: Esp32ConnectionStatus;
  connectionErrorDetail: string | null;
  readingValid: boolean;
  readingStale: boolean;
  readingAgeMs: number | null;
  pumpState: boolean; // Siempre false mientras PUMP_RELAY_PHYSICAL_ENABLED sea false
  pumpPhysicalEnabled: boolean;
  pumpAutoStoppedByDryRun: boolean;
  sensorConnected: boolean;
  wifiConnected: boolean;
  wifiRssi: number | null;
  latencyMs: number | null;
  connectionState: ConnectionState;
  activeChannel: CommChannel;
  reconnectAttempts: number;
  lastUpdate: Date | null;
  lastValidReadingAt: Date | null;
  nodeSensorId: string;
  monitoringStationId: string;
  lastPacketRawJson: string;
  firebaseConnected: boolean;
  ledAlertEnabled: boolean;
  ledPhysicalState: LedPhysicalState;
  ledDutyCyclePct: number; // 0, 30, 100
  esp32Reachable: boolean;
  lastLedCommandSent?: string;
}

export interface AndroidPermissionState {
  id: 'POST_NOTIFICATIONS' | 'NEARBY_WIFI_DEVICES' | 'BLUETOOTH_CONNECT';
  name: string;
  description: string;
  status: 'granted' | 'denied' | 'prompt';
  isRequired: boolean;
}

export interface IoTTelemetryPacket {
  protocol_version: '2.0.0-real-hcsr04';
  node_role: 'SENSOR_NODE_ESP32';
  station_role: 'MONITORING_STATION_ANDROID';
  device_id: string;
  timestamp: number | null;
  telemetry: {
    sensor_type: 'HC-SR04';
    sensor_status: SensorHardwareStatus;
    valid: boolean;
    calibrated: boolean;
    distance_cm: number | null;
    empty_distance_cm: number | null;
    full_distance_cm: number | null;
    water_level_pct: number | null;
    volume_liters: number | null;
    pump_relay_active: boolean;
    pump_physical_enabled: boolean;
    led_duty_pct: number;
  };
  alarms: {
    critical_level: boolean;
    medium_level: boolean;
    sensor_fault: boolean;
    uncalibrated: boolean;
    esp32_disconnected: boolean;
  };
}
