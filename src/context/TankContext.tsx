import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import {
  ScreenType,
  UserProfile,
  TankConfig,
  AlertItem,
  HistoryRecord,
  IoTTelemetry,
  AndroidPermissionState,
  IoTTelemetryPacket,
  AuditHistoryEvent,
  LedPhysicalState,
  SensorHardwareStatus,
  TankLevelStatus,
} from '../types';
import {
  signUpWithFirebase,
  signInWithFirebase,
  signOutFromFirebase,
  subscribeToAuthChanges,
} from '../services/authService';
import {
  subscribeToTankTelemetry,
  saveRealTelemetryToFirebase,
  updateTankAlert,
} from '../services/tankRtdbService';
import {
  recordRealMeasurementHistory,
  recordSystemAlert,
  subscribeToAuditHistory,
  subscribeToAlerts,
  subscribeToBomba,
  deleteAlertFromRtdb,
  clearAlertsInRtdb,
  clearHistoryInRtdb,
  getFormattedCurrentDate,
  getFormattedCurrentTime,
} from '../services/auditRtdbService';
import {
  fetchEsp32Sensor,
  postEsp32Calibration,
  postEsp32LedConfig,
  isValidIpv4,
} from '../services/esp32HttpService';
import {
  calculateLitersFromPercent,
  calculateWaterColumnCm,
  classifyWaterAlert,
  validateCalibration,
} from '../services/sensorCalculations';

const CONFIG_STORAGE_KEY = 'wtm_tank_config_v2';
const STALE_READING_THRESHOLD_MS = 10000;
const FIREBASE_WRITE_THROTTLE_MS = 10000;

interface TankContextType {
  currentScreen: ScreenType;
  setCurrentScreen: (screen: ScreenType) => void;
  user: UserProfile | null;
  login: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  register: (name: string, email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (updated: Partial<UserProfile>) => void;

  telemetry: IoTTelemetry;
  config: TankConfig;
  updateConfig: (newConfig: Partial<TankConfig>) => void;

  alerts: AlertItem[];
  dismissAlert: (id: string) => void;
  markAlertRead: (id: string) => void;
  clearAllAlerts: () => void;

  history: HistoryRecord[];
  auditEvents: AuditHistoryEvent[];
  clearAllHistory: () => Promise<void>;

  togglePump: (desiredState: boolean) => Promise<{ success: boolean; reason?: string }>;
  refreshTelemetry: () => Promise<void>;
  reconnectDevice: () => Promise<void>;

  saveTankCalibration: (
    emptyDistanceCm: number,
    fullDistanceCm: number,
    connectionOverride?: { esp32Ip?: string; esp32Port?: number; authToken?: string }
  ) => Promise<{ success: boolean; message: string }>;

  updateLedSettings: (
    ledEnabled: boolean,
    ledInverted?: boolean
  ) => Promise<{ success: boolean; message: string }>;

  permissions: AndroidPermissionState[];
  requestPermission: (id: AndroidPermissionState['id']) => void;
  revokePermission: (id: AndroidPermissionState['id']) => void;
  grantAllPermissions: () => void;

  currentPacket: IoTTelemetryPacket;
  isFirebaseActive: boolean;
}

const DEFAULT_CONFIG: TankConfig = {
  tankName: 'Estanque Principal',
  capacityLiters: null,
  emptyDistanceCm: null,
  fullDistanceCm: null,
  minAllowedLevelPercent: 18,
  mediumLevelPercent: 40,
  notificationsEnabled: true,
  soundAlertsEnabled: true,
  darkMode: false,
  esp32Ip: '',
  esp32Port: 8080,
  pollIntervalSec: 3,
  ledAlertEnabled: true,
  ledGpioPin: 2,
  esp32AuthToken: '',
};

const INITIAL_PERMISSIONS: AndroidPermissionState[] = [
  {
    id: 'POST_NOTIFICATIONS',
    name: 'Notificaciones del Sistema (Android 13+)',
    description: 'Permite mostrar avisos locales ante nivel crítico o desconexión del sensor HC-SR04.',
    status: 'granted',
    isRequired: true,
  },
  {
    id: 'NEARBY_WIFI_DEVICES',
    name: 'Acceso a Red Wi-Fi Local (HTTP LAN)',
    description: 'Necesario para comunicarse por HTTP en puerto 8080 con el ESP32 dentro de tu red 2.4 GHz.',
    status: 'granted',
    isRequired: true,
  },
  {
    id: 'BLUETOOTH_CONNECT',
    name: 'Bluetooth (Opcional / En reserva)',
    description: 'Reservado únicamente si en el futuro se habilita enlace BLE/RFCOMM.',
    status: 'prompt',
    isRequired: false,
  },
];

const INITIAL_TELEMETRY: Omit<IoTTelemetry, 'lastPacketRawJson'> = {
  waterLevelPercent: null,
  distanceCm: null,
  waterColumnCm: null,
  liters: null,
  calibrated: false,
  emptyDistanceCm: null,
  fullDistanceCm: null,
  sensorStatus: 'disconnected',
  esp32Status: 'disconnected',
  connectionErrorDetail: 'Configura la IP real de tu ESP32 en Ajustes para iniciar el monitoreo.',
  readingValid: false,
  readingStale: false,
  readingAgeMs: null,
  pumpState: false,
  pumpPhysicalEnabled: false,
  pumpAutoStoppedByDryRun: false,
  sensorConnected: false,
  wifiConnected: false,
  wifiRssi: null,
  latencyMs: null,
  connectionState: 'disconnected',
  activeChannel: 'wifi_local',
  reconnectAttempts: 0,
  lastUpdate: null,
  lastValidReadingAt: null,
  nodeSensorId: 'ESP32-NODE-01',
  monitoringStationId: 'ANDROID-STATION',
  firebaseConnected: false,
  ledAlertEnabled: true,
  ledPhysicalState: 'off',
  ledDutyCyclePct: 0,
  esp32Reachable: false,
  lastLedCommandSent: undefined,
};

const TankContext = createContext<TankContextType | null>(null);

function dutyToLedPhysicalState(dutyPct: number): LedPhysicalState {
  if (dutyPct >= 80) return 'on';
  if (dutyPct > 0) return 'dim';
  return 'off';
}

export const TankProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('splash');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [permissions, setPermissions] = useState<AndroidPermissionState[]>(INITIAL_PERMISSIONS);
  const [isFirebaseActive, setIsFirebaseActive] = useState<boolean>(false);

  const [config, setConfig] = useState<TankConfig>(() => {
    try {
      const saved = localStorage.getItem(CONFIG_STORAGE_KEY);
      if (!saved) return DEFAULT_CONFIG;
      const parsed = JSON.parse(saved) as Partial<TankConfig>;
      return {
        ...DEFAULT_CONFIG,
        ...parsed,
        capacityLiters:
          typeof parsed.capacityLiters === 'number' && parsed.capacityLiters > 0
            ? parsed.capacityLiters
            : null,
        emptyDistanceCm:
          typeof parsed.emptyDistanceCm === 'number' && parsed.emptyDistanceCm > 0
            ? parsed.emptyDistanceCm
            : null,
        fullDistanceCm:
          typeof parsed.fullDistanceCm === 'number' && parsed.fullDistanceCm > 0
            ? parsed.fullDistanceCm
            : null,
        esp32Ip: typeof parsed.esp32Ip === 'string' ? parsed.esp32Ip : '',
        esp32Port: typeof parsed.esp32Port === 'number' && parsed.esp32Port > 0 ? parsed.esp32Port : 8080,
        pollIntervalSec:
          typeof parsed.pollIntervalSec === 'number' && parsed.pollIntervalSec >= 2 && parsed.pollIntervalSec <= 10
            ? parsed.pollIntervalSec
            : 3,
      };
    } catch {
      return DEFAULT_CONFIG;
    }
  });

  const [telemetry, setTelemetry] = useState<Omit<IoTTelemetry, 'lastPacketRawJson'>>(INITIAL_TELEMETRY);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditHistoryEvent[]>([]);

  const configRef = useRef(config);
  configRef.current = config;

  const telemetryRef = useRef(telemetry);
  telemetryRef.current = telemetry;

  const pollSeqRef = useRef(0);
  const activeAbortRef = useRef<AbortController | null>(null);
  const lastFirebaseWriteAtRef = useRef<number>(0);
  const lastWrittenPercentRef = useRef<number | null>(null);
  const prevEsp32ConnectedRef = useRef<boolean | null>(null);
  const prevSensorStatusRef = useRef<SensorHardwareStatus | null>(null);
  const prevAlertBandRef = useRef<TankLevelStatus | null>(null);

  useEffect(() => {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    if (config.darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [config]);

  const addLocalAlert = useCallback(
    (item: Omit<AlertItem, 'id' | 'timestamp' | 'timeFormatted' | 'dateFormatted' | 'read'>) => {
      const now = new Date();
      const newAlert: AlertItem = {
        ...item,
        id: `local-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        timestamp: now.toISOString(),
        timeFormatted: now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        dateFormatted: getFormattedCurrentDate(),
        read: false,
      };
      setAlerts((prev) => [newAlert, ...prev].slice(0, 60));
    },
    []
  );

  // 1. Firebase Auth state listener
  useEffect(() => {
    const unsubscribeAuth = subscribeToAuthChanges((firebaseUser) => {
      if (firebaseUser) {
        setUser({
          name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Operador',
          email: firebaseUser.email || '',
          avatarUrl: firebaseUser.photoURL || '',
          registeredDate: firebaseUser.metadata.creationTime
            ? new Date(firebaseUser.metadata.creationTime).toLocaleDateString('es-ES')
            : 'Reciente',
          role: 'Operador de Estación IoT',
          phone: firebaseUser.phoneNumber || 'Sin configurar',
          encryptedToken: `fb_${firebaseUser.uid}`,
          lastLoginTimestamp: new Date().toISOString(),
        });
      } else {
        setUser(null);
      }
    });
    return () => unsubscribeAuth();
  }, []);

  // 2. Firebase RTDB listeners (NUNCA inyectan datos falsos ni sobrescriben el estado en vivo del sensor)
  useEffect(() => {
    const unsubscribeRtdb = subscribeToTankTelemetry(
      (_data) => {
        setIsFirebaseActive(true);
        setTelemetry((prev) => ({ ...prev, firebaseConnected: true }));
      },
      () => {
        setIsFirebaseActive(false);
        setTelemetry((prev) => ({ ...prev, firebaseConnected: false }));
      }
    );

    const unsubscribeAudit = subscribeToAuditHistory(
      (events) => {
        setAuditEvents(events);
        const currentCapacity = configRef.current.capacityLiters;
        const mappedHistory: HistoryRecord[] = events.map((e) => {
          const parsedPct =
            e.nivel && e.nivel !== 'SIN CALIBRAR' ? parseFloat(e.nivel.replace('%', '')) : NaN;
          const levelPercent = Number.isFinite(parsedPct) ? parsedPct : null;
          const status =
            levelPercent !== null
              ? classifyWaterAlert(
                  levelPercent,
                  configRef.current.minAllowedLevelPercent,
                  configRef.current.mediumLevelPercent
                ) || 'unknown'
              : e.nivel === 'SIN CALIBRAR'
              ? 'uncalibrated'
              : 'unknown';

          return {
            id: e.id || `evt-${e.timestamp || Date.now()}`,
            timestamp: new Date(e.timestamp || Date.now()).toISOString(),
            dateFormatted: e.fecha || getFormattedCurrentDate(),
            timeFormatted: e.hora || getFormattedCurrentTime(),
            levelPercent,
            distanceCm: e.distanciaCm ?? null,
            liters: calculateLitersFromPercent(levelPercent, currentCapacity),
            pumpState: e.estado,
            status,
            usuario: e.usuario,
            correo: e.correo,
            accion: e.accion,
            modo: e.modo,
            motivo: e.motivo,
            nivel: e.nivel,
            source: e.fuente || 'legacy',
          };
        });
        setHistory(mappedHistory);
      },
      () => {
        // Offline fallback silent
      }
    );

    const unsubscribeAlerts = subscribeToAlerts(
      (fbAlerts) => {
        const mappedAlerts: AlertItem[] = fbAlerts.map((a) => {
          const isCrit =
            a.prioridad === 'alta' ||
            a.tipo.toLowerCase().includes('crítico') ||
            a.tipo.toLowerCase().includes('sensor');
          const isWarn = a.prioridad === 'media' || a.tipo.toLowerCase().includes('calibr');
          return {
            id: a.id || `alt-${a.timestamp || Date.now()}`,
            title: a.tipo,
            description: a.mensaje,
            type: isCrit ? 'critical' : isWarn ? 'warning' : 'info',
            timestamp: new Date(a.timestamp || Date.now()).toISOString(),
            timeFormatted: a.hora || getFormattedCurrentTime(),
            dateFormatted: a.fecha || getFormattedCurrentDate(),
            read: false,
            code: a.tipo.toLowerCase().includes('calibr')
              ? 'UNCALIBRATED'
              : a.tipo.toLowerCase().includes('sensor')
              ? 'SENSOR_DISCONNECTED'
              : a.tipo.toLowerCase().includes('wi-fi') || a.tipo.toLowerCase().includes('conexión')
              ? 'WIFI_LOST'
              : a.prioridad === 'media'
              ? 'LEVEL_MEDIUM'
              : 'LEVEL_CRITICAL',
            prioridad: a.prioridad,
          };
        });
        setAlerts(mappedAlerts);
      },
      () => {
        // Offline fallback silent
      }
    );

    const unsubscribeBomba = subscribeToBomba((data) => {
      if (!data) return;
      setTelemetry((prev) => ({
        ...prev,
        pumpPhysicalEnabled: Boolean(data.habilitadaFisicamente),
      }));
    });

    return () => {
      unsubscribeRtdb();
      unsubscribeAudit();
      unsubscribeAlerts();
      unsubscribeBomba();
    };
  }, []);

  // 3. Real ESP32 Polling Engine with AbortController & monotonic sequence guard
  const pollSensorOnce = useCallback(async (isManualRetry = false) => {
    const cfg = configRef.current;

    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
    }
    const controller = new AbortController();
    activeAbortRef.current = controller;
    const seq = ++pollSeqRef.current;

    if (!cfg.esp32Ip.trim() || !isValidIpv4(cfg.esp32Ip)) {
      if (seq !== pollSeqRef.current) return;
      setTelemetry((prev) => ({
        ...prev,
        esp32Status: 'disconnected',
        sensorStatus: 'disconnected',
        connectionState: 'disconnected',
        esp32Reachable: false,
        wifiConnected: false,
        sensorConnected: false,
        readingValid: false,
        readingStale: false,
        waterLevelPercent: null,
        distanceCm: null,
        waterColumnCm: null,
        liters: null,
        ledDutyCyclePct: 0,
        ledPhysicalState: 'off',
        connectionErrorDetail: 'Ingresa la dirección IPv4 real de tu ESP32 en Ajustes.',
      }));
      return;
    }

    if (isManualRetry) {
      setTelemetry((prev) => ({
        ...prev,
        esp32Status: 'connecting',
        connectionState: 'reconnecting',
        reconnectAttempts: prev.reconnectAttempts + 1,
      }));
    }

    const res = await fetchEsp32Sensor(cfg.esp32Ip, cfg.esp32Port || 8080, 2400, controller.signal);

    if (seq !== pollSeqRef.current || controller.signal.aborted) {
      return;
    }

    if (!res.success || !res.data) {
      const wasConnected = prevEsp32ConnectedRef.current === true;
      prevEsp32ConnectedRef.current = false;

      setTelemetry((prev) => ({
        ...prev,
        esp32Status: res.connectionStatus,
        sensorStatus: 'disconnected',
        connectionState: 'disconnected',
        esp32Reachable: false,
        wifiConnected: false,
        wifiRssi: null,
        latencyMs: res.latencyMs,
        sensorConnected: false,
        readingValid: false,
        readingStale: prev.lastValidReadingAt !== null,
        waterLevelPercent: null,
        distanceCm: null,
        waterColumnCm: null,
        liters: null,
        ledDutyCyclePct: 0,
        ledPhysicalState: 'off',
        connectionErrorDetail: res.errorMessage,
      }));

      if (wasConnected) {
        const msg = res.errorMessage || `No hay respuesta del ESP32 en ${cfg.esp32Ip}:${cfg.esp32Port}`;
        addLocalAlert({
          title: 'ESP32 desconectado',
          description: msg,
          type: 'critical',
          code: 'WIFI_LOST',
          prioridad: 'alta',
        });
        void recordSystemAlert('ESP32 desconectado', msg, 'alta');
      }
      return;
    }

    // Valid HTTP JSON payload received from real ESP32
    const d = res.data;
    const now = new Date();
    const wasConnected = prevEsp32ConnectedRef.current;
    prevEsp32ConnectedRef.current = true;

    // Sync NVS calibration reported by ESP32 into local config if present
    if (d.calibrated && d.emptyDistanceCm !== null && d.fullDistanceCm !== null) {
      if (
        cfg.emptyDistanceCm !== d.emptyDistanceCm ||
        cfg.fullDistanceCm !== d.fullDistanceCm
      ) {
        setConfig((prev) => {
          const next = {
            ...prev,
            emptyDistanceCm: d.emptyDistanceCm,
            fullDistanceCm: d.fullDistanceCm,
          };
          configRef.current = next;
          return next;
        });
      }
    }

    const levelPct = d.valid && d.calibrated ? d.waterLevelPercent : null;
    const distanceCm = d.valid ? d.distanceCm : null;
    const liters = calculateLitersFromPercent(levelPct, cfg.capacityLiters);
    const waterColumnCm =
      d.valid && d.calibrated
        ? calculateWaterColumnCm(d.distanceCm, d.emptyDistanceCm)
        : null;
    const readingStale =
      !d.valid ||
      (typeof d.readingAgeMs === 'number' && d.readingAgeMs > STALE_READING_THRESHOLD_MS);
    const ledDutyPct = d.valid && d.calibrated ? d.dutyPct : 0;

    setTelemetry((prev) => ({
      ...prev,
      esp32Status: 'connected',
      sensorStatus: d.sensorStatus,
      connectionState: 'connected',
      connectionErrorDetail: null,
      esp32Reachable: true,
      wifiConnected: d.wifiConnected || true,
      wifiRssi: d.rssi,
      latencyMs: res.latencyMs,
      sensorConnected: d.valid,
      readingValid: d.valid,
      readingStale,
      readingAgeMs: d.readingAgeMs,
      calibrated: d.calibrated,
      emptyDistanceCm: d.emptyDistanceCm,
      fullDistanceCm: d.fullDistanceCm,
      waterLevelPercent: levelPct,
      distanceCm,
      waterColumnCm,
      liters,
      pumpState: d.relayPhysicalEnabled ? d.relayState : false,
      pumpPhysicalEnabled: d.relayPhysicalEnabled,
      ledAlertEnabled: d.ledEnabled,
      ledDutyCyclePct: ledDutyPct,
      ledPhysicalState: dutyToLedPhysicalState(ledDutyPct),
      nodeSensorId: d.device,
      lastUpdate: now,
      lastValidReadingAt: d.valid ? now : prev.lastValidReadingAt,
    }));

    if (wasConnected === false) {
      addLocalAlert({
        title: 'Conexión con ESP32 restablecida',
        description: `Comunicación activa con ${d.device} (${cfg.esp32Ip}:${cfg.esp32Port}).`,
        type: 'info',
        code: 'SYSTEM_RESTORED',
        prioridad: 'baja',
      });
    }

    // Track sensor fault transitions (sin spam)
    const prevSensorStatus = prevSensorStatusRef.current;
    if (prevSensorStatus !== d.sensorStatus) {
      prevSensorStatusRef.current = d.sensorStatus;
      if (d.sensorStatus === 'no_response' || d.sensorStatus === 'invalid') {
        const msg =
          d.sensorStatus === 'no_response'
            ? 'El sensor HC-SR04 no respondió al pulso ultrasónico (GPIO 18/19).'
            : 'Lectura fuera del rango físico válido del HC-SR04 (2 - 400 cm).';
        addLocalAlert({
          title: 'Sensor sin respuesta',
          description: msg,
          type: 'critical',
          code: 'SENSOR_DISCONNECTED',
          prioridad: 'alta',
        });
        void updateTankAlert('Sensor HC-SR04 sin respuesta');
        void recordSystemAlert('Sensor sin respuesta', msg, 'alta');
        void recordRealMeasurementHistory({
          accion: 'Fallo de lectura HC-SR04',
          nivelPct: null,
          distanciaCm: null,
          estadoSensor: d.sensorStatus,
          motivo: msg,
        });
      } else if (d.sensorStatus === 'uncalibrated' && prevSensorStatus !== null) {
        addLocalAlert({
          title: 'Sensor sin calibrar',
          description: `Sensor midiendo ${distanceCm} cm. Configura distancia vacío y lleno en Ajustes.`,
          type: 'warning',
          code: 'UNCALIBRATED',
          prioridad: 'media',
        });
      }
    }

    // Track threshold transitions for calibrated valid readings
    const alertBand = classifyWaterAlert(
      levelPct,
      cfg.minAllowedLevelPercent,
      cfg.mediumLevelPercent
    );
    const alertBandChanged = alertBand !== null && alertBand !== prevAlertBandRef.current;
    if (alertBandChanged) {
      prevAlertBandRef.current = alertBand;
      if (alertBand === 'critical' && levelPct !== null) {
        const msg = `Nivel real crítico en ${levelPct}% (${distanceCm} cm). LED integrado al 100%.`;
        addLocalAlert({
          title: 'Nivel crítico de agua',
          description: msg,
          type: 'critical',
          code: 'LEVEL_CRITICAL',
          prioridad: 'alta',
        });
        void recordSystemAlert('Nivel crítico de agua', msg, 'alta');
        void recordRealMeasurementHistory({
          accion: 'Alerta nivel crítico HC-SR04',
          nivelPct: levelPct,
          distanciaCm: distanceCm,
          estadoSensor: d.sensorStatus,
          motivo: `Nivel <= ${cfg.minAllowedLevelPercent}%`,
        });
      } else if (alertBand === 'medium' && levelPct !== null) {
        const msg = `Nivel real en advertencia: ${levelPct}% (${distanceCm} cm). LED integrado al 30%.`;
        addLocalAlert({
          title: 'Nivel medio de reserva',
          description: msg,
          type: 'warning',
          code: 'LEVEL_MEDIUM',
          prioridad: 'media',
        });
        void recordSystemAlert('Nivel medio de agua', msg, 'media');
      }
    }

    // Persist verified real measurement to Firebase RTDB (throttled)
    if (d.valid && distanceCm !== null) {
      const elapsedSinceWrite = Date.now() - lastFirebaseWriteAtRef.current;
      const pctDelta =
        levelPct !== null && lastWrittenPercentRef.current !== null
          ? Math.abs(levelPct - lastWrittenPercentRef.current)
          : 999;

      if (
        alertBandChanged ||
        elapsedSinceWrite >= FIREBASE_WRITE_THROTTLE_MS ||
        pctDelta >= 1
      ) {
        lastFirebaseWriteAtRef.current = Date.now();
        lastWrittenPercentRef.current = levelPct;
        const alertText =
          alertBand === 'critical'
            ? `Nivel crítico (${levelPct}%)`
            : alertBand === 'medium'
            ? `Nivel medio (${levelPct}%)`
            : alertBand === 'normal'
            ? `Nivel normal (${levelPct}%)`
            : 'Sensor sin calibrar';
        void saveRealTelemetryToFirebase({
          distanciaCm: distanceCm,
          porcentaje: levelPct,
          estadoSensor: d.sensorStatus,
          calibrado: d.calibrated,
          alerta: alertText,
          deviceId: d.device,
        });
      }
    }
  }, [addLocalAlert]);

  // Trigger polling loop every 2-3s
  useEffect(() => {
    void pollSensorOnce(false);
    const intervalMs = Math.max(2000, Math.min(10000, (config.pollIntervalSec || 3) * 1000));
    const timer = setInterval(() => {
      void pollSensorOnce(false);
    }, intervalMs);

    return () => {
      clearInterval(timer);
      if (activeAbortRef.current) {
        activeAbortRef.current.abort();
      }
    };
  }, [config.esp32Ip, config.esp32Port, config.pollIntervalSec, pollSensorOnce]);

  // Freshness monitor every 1s to flag stale readings (>10s)
  useEffect(() => {
    const timer = setInterval(() => {
      setTelemetry((prev) => {
        if (!prev.lastValidReadingAt) return prev;
        const ageMs = Date.now() - prev.lastValidReadingAt.getTime();
        const isStale = ageMs > STALE_READING_THRESHOLD_MS;
        if (prev.readingStale === isStale && prev.readingAgeMs !== null && Math.abs(prev.readingAgeMs - ageMs) < 900) {
          return prev;
        }
        return {
          ...prev,
          readingStale: isStale,
          readingAgeMs: ageMs,
        };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const updateConfig = useCallback((newConfig: Partial<TankConfig>) => {
    const nextSnapshot = { ...configRef.current, ...newConfig };
    configRef.current = nextSnapshot;
    setConfig((prev) => {
      const next = { ...prev, ...newConfig };
      configRef.current = next;
      return next;
    });
  }, []);

  const refreshTelemetry = useCallback(async () => {
    await pollSensorOnce(false);
  }, [pollSensorOnce]);

  const reconnectDevice = useCallback(async () => {
    await pollSensorOnce(true);
  }, [pollSensorOnce]);

  const saveTankCalibration = useCallback(
    async (
      emptyDistanceCm: number,
      fullDistanceCm: number,
      connectionOverride?: { esp32Ip?: string; esp32Port?: number; authToken?: string }
    ) => {
      const check = validateCalibration(emptyDistanceCm, fullDistanceCm);
      if (!check.valid) {
        return { success: false, message: check.error || 'Calibración inválida.' };
      }

      const cfg = configRef.current;
      const targetIp = (connectionOverride?.esp32Ip ?? cfg.esp32Ip).trim();
      const targetPort = connectionOverride?.esp32Port ?? (cfg.esp32Port || 8080);
      const targetToken = (connectionOverride?.authToken ?? cfg.esp32AuthToken ?? '').trim();

      const res = await postEsp32Calibration({
        esp32Ip: targetIp,
        esp32Port: targetPort,
        authToken: targetToken,
        emptyDistanceCm,
        fullDistanceCm,
      });

      if (!res.success) {
        return { success: false, message: res.message };
      }

      updateConfig({ emptyDistanceCm, fullDistanceCm });
      void recordRealMeasurementHistory({
        accion: 'Calibración guardada en ESP32',
        nivelPct: res.data?.waterLevelPercent ?? null,
        distanciaCm: res.data?.distanceCm ?? telemetryRef.current.distanceCm,
        estadoSensor: res.data?.sensorStatus || 'ok',
        motivo: `Vacío: ${emptyDistanceCm} cm • Lleno: ${fullDistanceCm} cm`,
      });
      await pollSensorOnce(false);
      return { success: true, message: res.message };
    },
    [pollSensorOnce, updateConfig]
  );

  const updateLedSettings = useCallback(
    async (ledEnabled: boolean, ledInverted?: boolean) => {
      const cfg = configRef.current;
      updateConfig({ ledAlertEnabled: ledEnabled });
      const res = await postEsp32LedConfig({
        esp32Ip: cfg.esp32Ip,
        esp32Port: cfg.esp32Port || 8080,
        authToken: cfg.esp32AuthToken,
        ledEnabled,
        ledInverted,
      });
      setTelemetry((prev) => ({
        ...prev,
        ledAlertEnabled: ledEnabled,
        lastLedCommandSent: res.message,
      }));
      if (res.success) {
        await pollSensorOnce(false);
      }
      return { success: res.success, message: res.message };
    },
    [pollSensorOnce, updateConfig]
  );

  const togglePump = useCallback(async (_desiredState: boolean) => {
    const reason =
      'Activación física de la bomba (GPIO 26) desactivada por seguridad hasta confirmar cableado y prueba eléctrica del relé.';
    addLocalAlert({
      title: 'Acción de bomba bloqueada',
      description: reason,
      type: 'warning',
      code: 'PUMP_LOCKED',
      prioridad: 'media',
    });
    return { success: false, reason };
  }, [addLocalAlert]);

  const dismissAlert = useCallback(async (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    await deleteAlertFromRtdb(id);
  }, []);

  const markAlertRead = useCallback((id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, read: true } : a)));
  }, []);

  const clearAllAlerts = useCallback(async () => {
    setAlerts([]);
    await clearAlertsInRtdb();
  }, []);

  const clearAllHistory = useCallback(async () => {
    setAuditEvents([]);
    setHistory([]);
    await clearHistoryInRtdb();
  }, []);

  const requestPermission = useCallback((id: AndroidPermissionState['id']) => {
    setPermissions((prev) => prev.map((p) => (p.id === id ? { ...p, status: 'granted' } : p)));
  }, []);

  const revokePermission = useCallback((id: AndroidPermissionState['id']) => {
    setPermissions((prev) => prev.map((p) => (p.id === id ? { ...p, status: 'denied' } : p)));
  }, []);

  const grantAllPermissions = useCallback(() => {
    setPermissions((prev) => prev.map((p) => ({ ...p, status: 'granted' })));
  }, []);

  const login = useCallback(async (email: string, pass: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return { success: false, error: 'Formato de correo electrónico inválido.' };
    }
    if (pass.length < 6) {
      return { success: false, error: 'La contraseña debe tener al menos 6 caracteres.' };
    }

    const result = await signInWithFirebase(email, pass);
    if (result.success && result.user) {
      setUser({
        name: result.user.displayName || email.split('@')[0],
        email: result.user.email || email.trim(),
        avatarUrl: result.user.photoURL || '',
        registeredDate: result.user.metadata.creationTime
          ? new Date(result.user.metadata.creationTime).toLocaleDateString('es-ES')
          : 'Reciente',
        role: 'Operador de Estación IoT',
        phone: result.user.phoneNumber || 'Sin configurar',
        encryptedToken: `fb_${result.user.uid}`,
        lastLoginTimestamp: new Date().toISOString(),
      });
      setCurrentScreen('dashboard');
      return { success: true };
    }
    return {
      success: false,
      error: result.error || 'No se pudo iniciar sesión en Firebase. Verifique sus credenciales.',
    };
  }, []);

  const register = useCallback(async (name: string, email: string, pass: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return { success: false, error: 'Formato de correo inválido.' };
    }
    if (pass.length < 6) {
      return { success: false, error: 'La contraseña debe contener al menos 6 caracteres.' };
    }

    const result = await signUpWithFirebase(name, email, pass);
    if (result.success && result.user) {
      setUser({
        name: name.trim(),
        email: email.trim(),
        avatarUrl: '',
        registeredDate: 'Hoy',
        role: 'Operador de Estación IoT',
        phone: 'Sin configurar',
        encryptedToken: `fb_${result.user.uid}`,
        lastLoginTimestamp: new Date().toISOString(),
      });
      setCurrentScreen('dashboard');
      return { success: true };
    }
    return {
      success: false,
      error: result.error || 'No se pudo completar el registro en Firebase.',
    };
  }, []);

  const logout = useCallback(async () => {
    await signOutFromFirebase();
    setUser(null);
    setCurrentScreen('dashboard');
  }, []);

  const updateProfile = useCallback((updated: Partial<UserProfile>) => {
    setUser((prev) => (prev ? { ...prev, ...updated } : null));
  }, []);

  const currentPacket: IoTTelemetryPacket = useMemo(() => {
    const levelBand = classifyWaterAlert(
      telemetry.waterLevelPercent,
      config.minAllowedLevelPercent,
      config.mediumLevelPercent
    );
    return {
      protocol_version: '2.0.0-real-hcsr04',
      node_role: 'SENSOR_NODE_ESP32',
      station_role: 'MONITORING_STATION_ANDROID',
      device_id: telemetry.nodeSensorId,
      timestamp: telemetry.lastUpdate ? Math.floor(telemetry.lastUpdate.getTime() / 1000) : null,
      telemetry: {
        sensor_type: 'HC-SR04',
        sensor_status: telemetry.sensorStatus,
        valid: telemetry.readingValid,
        calibrated: telemetry.calibrated,
        distance_cm: telemetry.distanceCm,
        empty_distance_cm: telemetry.emptyDistanceCm,
        full_distance_cm: telemetry.fullDistanceCm,
        water_level_pct: telemetry.waterLevelPercent,
        volume_liters: telemetry.liters,
        pump_relay_active: telemetry.pumpState,
        pump_physical_enabled: telemetry.pumpPhysicalEnabled,
        led_duty_pct: telemetry.ledDutyCyclePct,
      },
      alarms: {
        critical_level: levelBand === 'critical',
        medium_level: levelBand === 'medium',
        sensor_fault:
          telemetry.sensorStatus === 'no_response' || telemetry.sensorStatus === 'invalid',
        uncalibrated: telemetry.sensorStatus === 'uncalibrated',
        esp32_disconnected: telemetry.esp32Status !== 'connected',
      },
    };
  }, [telemetry, config.minAllowedLevelPercent, config.mediumLevelPercent]);

  const lastPacketRawJson = useMemo(() => JSON.stringify(currentPacket, null, 2), [currentPacket]);

  const fullTelemetry: IoTTelemetry = useMemo(
    () => ({
      ...telemetry,
      lastPacketRawJson,
    }),
    [telemetry, lastPacketRawJson]
  );

  const value = useMemo(
    () => ({
      currentScreen,
      setCurrentScreen,
      user,
      login,
      register,
      logout,
      updateProfile,
      telemetry: fullTelemetry,
      config,
      updateConfig,
      alerts,
      dismissAlert,
      markAlertRead,
      clearAllAlerts,
      history,
      auditEvents,
      clearAllHistory,
      togglePump,
      refreshTelemetry,
      reconnectDevice,
      saveTankCalibration,
      updateLedSettings,
      permissions,
      requestPermission,
      revokePermission,
      grantAllPermissions,
      currentPacket,
      isFirebaseActive,
    }),
    [
      currentScreen,
      user,
      login,
      register,
      logout,
      updateProfile,
      fullTelemetry,
      config,
      updateConfig,
      alerts,
      dismissAlert,
      markAlertRead,
      clearAllAlerts,
      history,
      auditEvents,
      clearAllHistory,
      togglePump,
      refreshTelemetry,
      reconnectDevice,
      saveTankCalibration,
      updateLedSettings,
      permissions,
      requestPermission,
      revokePermission,
      grantAllPermissions,
      currentPacket,
      isFirebaseActive,
    ]
  );

  return <TankContext.Provider value={value}>{children}</TankContext.Provider>;
};

export const useTank = () => {
  const ctx = useContext(TankContext);
  if (!ctx) throw new Error('useTank must be used within TankProvider');
  return ctx;
};
