import {
  ref,
  push,
  set,
  onValue,
  remove,
} from 'firebase/database';
import { rtdb } from '../firebase/config';
import {
  AuditHistoryEvent,
  FirebaseAlertEvent,
  BombaRtdbData,
  UsuarioRtdbData,
} from '../types';

const BOMBA_REF_PATH = 'bomba';
const USUARIOS_REF_PATH = 'usuarios';
const HISTORIAL_REF_PATH = 'historial';
const ALERTAS_REF_PATH = 'alertas';

export const getFormattedCurrentDate = (): string => {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();
  return `${day}/${month}/${year}`;
};

export const getFormattedCurrentTime = (): string => {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

export const saveUserToRtdb = async (
  uid: string,
  nombre: string,
  correo: string
): Promise<void> => {
  try {
    if (!uid) return;
    const userRef = ref(rtdb, `${USUARIOS_REF_PATH}/${uid}`);
    const userData: UsuarioRtdbData = {
      nombre: nombre || correo || 'Operador',
      correo: correo || '',
      ultimoAcceso: new Date().toISOString(),
    };
    await set(userRef, userData);
  } catch (err) {
    console.warn('[Firebase RTDB saveUserToRtdb Warning]:', err);
  }
};

export const subscribeToBomba = (
  onData: (data: BombaRtdbData | null) => void,
  onError?: (err: Error) => void
): (() => void) => {
  try {
    const bombaRef = ref(rtdb, BOMBA_REF_PATH);
    const unsubscribe = onValue(
      bombaRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          onData(null);
          return;
        }
        const val = snapshot.val();
        onData({
          estado: val.estado === 'ON' || val.estado === true ? 'ON' : 'OFF',
          ultimaActualizacion: val.ultimaActualizacion || '',
          habilitadaFisicamente: false,
        });
      },
      (err) => {
        if (onError) onError(err);
      }
    );
    return () => unsubscribe();
  } catch {
    return () => {};
  }
};

/**
 * Registra una medición o evento real del sensor HC-SR04 en historial/ etiquetado como fuente real.
 */
export const recordRealMeasurementHistory = async (params: {
  accion: string;
  nivelPct: number | null;
  distanciaCm: number | null;
  estadoSensor: string;
  motivo?: string;
}): Promise<string | null> => {
  try {
    const historialRef = ref(rtdb, HISTORIAL_REF_PATH);
    const newEventRef = push(historialRef);
    const eventPayload: AuditHistoryEvent = {
      usuario: 'Sensor HC-SR04 (ESP32)',
      correo: 'esp32-hc-sr04@local',
      accion: params.accion,
      modo: 'automatico',
      motivo: params.motivo,
      nivel: params.nivelPct !== null ? `${params.nivelPct}%` : 'SIN CALIBRAR',
      distanciaCm: params.distanciaCm,
      estadoSensor: params.estadoSensor,
      fuente: 'esp32-hc-sr04',
      fecha: getFormattedCurrentDate(),
      hora: getFormattedCurrentTime(),
      estado: 'OFF',
      timestamp: Date.now(),
    };
    await set(newEventRef, eventPayload);
    return newEventRef.key;
  } catch (err) {
    console.warn('[Firebase RTDB recordRealMeasurementHistory Warning]:', err);
    return null;
  }
};

/**
 * Registra una alerta real del sistema en alertas/ sin datos ficticios.
 */
export const recordSystemAlert = async (
  tipo: string,
  mensaje: string,
  prioridad: 'alta' | 'media' | 'baja' = 'alta'
): Promise<string | null> => {
  try {
    const alertasRef = ref(rtdb, ALERTAS_REF_PATH);
    const newAlertRef = push(alertasRef);
    const alertPayload: FirebaseAlertEvent = {
      tipo,
      mensaje,
      fecha: getFormattedCurrentDate(),
      hora: getFormattedCurrentTime(),
      prioridad,
      fuente: 'esp32-hc-sr04',
      timestamp: Date.now(),
    };
    await set(newAlertRef, alertPayload);
    return newAlertRef.key;
  } catch (err) {
    console.warn('[Firebase RTDB recordSystemAlert Warning]:', err);
    return null;
  }
};

/**
 * Escucha historial/ en tiempo real diferenciando mediciones reales (esp32-hc-sr04)
 * de registros históricos previos sin borrar datos existentes del usuario.
 */
export const subscribeToAuditHistory = (
  onData: (events: AuditHistoryEvent[]) => void,
  onError?: (err: Error) => void
): (() => void) => {
  try {
    const historialRef = ref(rtdb, HISTORIAL_REF_PATH);

    const unsubscribe = onValue(
      historialRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          onData([]);
          return;
        }
        const val = snapshot.val();
        const events: AuditHistoryEvent[] = [];

        Object.keys(val).forEach((key) => {
          const item = val[key];
          if (!item || typeof item !== 'object') return;
          const isReal = item.fuente === 'esp32-hc-sr04';
          events.push({
            id: key,
            usuario: item.usuario || 'Registro',
            correo: item.correo || '',
            accion: item.accion || 'Evento registrado',
            modo: item.modo === 'automatico' ? 'automatico' : 'manual',
            fecha: item.fecha || '',
            hora: item.hora || '',
            estado: item.estado === 'ON' ? 'ON' : 'OFF',
            motivo: item.motivo,
            nivel: item.nivel,
            distanciaCm:
              typeof item.distanciaCm === 'number' && Number.isFinite(item.distanciaCm)
                ? item.distanciaCm
                : null,
            estadoSensor: typeof item.estadoSensor === 'string' ? item.estadoSensor : undefined,
            fuente: isReal ? 'esp32-hc-sr04' : 'legacy',
            timestamp: typeof item.timestamp === 'number' ? item.timestamp : undefined,
          });
        });

        events.sort((a, b) => {
          const tA = a.timestamp || parseDateAndTimeToMillis(a.fecha, a.hora);
          const tB = b.timestamp || parseDateAndTimeToMillis(b.fecha, b.hora);
          return tB - tA;
        });

        onData(events);
      },
      (error) => {
        console.warn('[Firebase RTDB subscribeToAuditHistory Warning]:', error.message);
        if (onError) onError(error);
      }
    );

    return () => unsubscribe();
  } catch {
    return () => {};
  }
};

/**
 * Escucha alertas/ en tiempo real sin inicializar alertas de demostración.
 */
export const subscribeToAlerts = (
  onData: (alerts: FirebaseAlertEvent[]) => void,
  onError?: (err: Error) => void
): (() => void) => {
  try {
    const alertasRef = ref(rtdb, ALERTAS_REF_PATH);

    const unsubscribe = onValue(
      alertasRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          onData([]);
          return;
        }
        const val = snapshot.val();
        const alertsList: FirebaseAlertEvent[] = [];

        Object.keys(val).forEach((key) => {
          const item = val[key];
          if (!item || typeof item !== 'object') return;
          alertsList.push({
            id: key,
            tipo: item.tipo || 'Alerta del Sistema',
            mensaje: item.mensaje || '',
            fecha: item.fecha || '',
            hora: item.hora || '',
            prioridad: item.prioridad || 'media',
            fuente: item.fuente === 'esp32-hc-sr04' ? 'esp32-hc-sr04' : 'legacy',
            timestamp: typeof item.timestamp === 'number' ? item.timestamp : undefined,
          });
        });

        alertsList.sort((a, b) => {
          const tA = a.timestamp || parseDateAndTimeToMillis(a.fecha, a.hora);
          const tB = b.timestamp || parseDateAndTimeToMillis(b.fecha, b.hora);
          return tB - tA;
        });

        onData(alertsList);
      },
      (error) => {
        console.warn('[Firebase RTDB subscribeToAlerts Warning]:', error.message);
        if (onError) onError(error);
      }
    );

    return () => unsubscribe();
  } catch {
    return () => {};
  }
};

export const deleteAlertFromRtdb = async (alertId: string): Promise<boolean> => {
  try {
    const alertRef = ref(rtdb, `${ALERTAS_REF_PATH}/${alertId}`);
    await remove(alertRef);
    return true;
  } catch (err) {
    console.warn('[Firebase RTDB deleteAlert Warning]:', err);
    return false;
  }
};

export const clearAlertsInRtdb = async (): Promise<boolean> => {
  try {
    const alertasRef = ref(rtdb, ALERTAS_REF_PATH);
    await remove(alertasRef);
    return true;
  } catch (err) {
    console.warn('[Firebase RTDB clearAlerts Warning]:', err);
    return false;
  }
};

export const clearHistoryInRtdb = async (): Promise<boolean> => {
  try {
    const historialRef = ref(rtdb, HISTORIAL_REF_PATH);
    await remove(historialRef);
    return true;
  } catch (err) {
    console.warn('[Firebase RTDB clearHistory Warning]:', err);
    return false;
  }
};

const parseDateAndTimeToMillis = (fechaStr: string, horaStr: string): number => {
  try {
    const [day, month, year] = fechaStr.split('/').map(Number);
    const [hours, minutes] = horaStr.split(':').map(Number);
    if (day && month && year) {
      return new Date(year, month - 1, day, hours || 0, minutes || 0).getTime();
    }
  } catch {
    // ignore
  }
  return 0;
};
