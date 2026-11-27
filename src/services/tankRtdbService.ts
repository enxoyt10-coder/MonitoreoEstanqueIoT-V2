import {
  ref,
  onValue,
  update,
  DatabaseReference,
} from 'firebase/database';
import { doc, setDoc } from 'firebase/firestore';
import { rtdb, firestore } from '../firebase/config';

export interface EstanqueRtdbData {
  nivelAgua: number | null;
  distanciaCm: number | null;
  estadoSensor: string;
  calibrado: boolean;
  estadoBomba: boolean;
  alerta: string;
  deviceId: string;
  fuente: 'esp32-hc-sr04' | 'legacy';
  ultimaActualizacion: string | number;
}

const ESTANQUE_REF_PATH = 'estanque';

/**
 * Escucha telemetría almacenada en Firebase Realtime Database sin inventar datos si el nodo no existe.
 * Solo interpreta registros reales; no escribe semillas ficticias.
 */
export const subscribeToTankTelemetry = (
  onData: (data: EstanqueRtdbData | null) => void,
  onError?: (error: Error) => void
): (() => void) => {
  try {
    const tankRef: DatabaseReference = ref(rtdb, ESTANQUE_REF_PATH);

    const unsubscribe = onValue(
      tankRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          onData(null);
          return;
        }
        const val = snapshot.val();
        if (!val || typeof val !== 'object') {
          onData(null);
          return;
        }
        const isRealSource = val.fuente === 'esp32-hc-sr04';
        onData({
          nivelAgua:
            isRealSource && typeof val.nivelAgua === 'number' && Number.isFinite(val.nivelAgua)
              ? val.nivelAgua
              : null,
          distanciaCm:
            isRealSource && typeof val.distanciaCm === 'number' && Number.isFinite(val.distanciaCm)
              ? val.distanciaCm
              : null,
          estadoSensor: typeof val.estadoSensor === 'string' ? val.estadoSensor : 'desconocido',
          calibrado: Boolean(val.calibrado),
          estadoBomba: Boolean(val.estadoBomba),
          alerta: typeof val.alerta === 'string' ? val.alerta : '',
          deviceId: typeof val.deviceId === 'string' ? val.deviceId : 'ESP32-NODE-01',
          fuente: isRealSource ? 'esp32-hc-sr04' : 'legacy',
          ultimaActualizacion: val.ultimaActualizacion || '',
        });
      },
      (error) => {
        console.warn('[Firebase RTDB Read Warning]:', error.message);
        if (onError) onError(error);
      }
    );

    return () => {
      unsubscribe();
    };
  } catch (err) {
    console.warn('[Firebase RTDB Init Error]:', err);
    return () => {};
  }
};

export const syncToFirestore = async (data: Partial<EstanqueRtdbData>): Promise<void> => {
  try {
    const docRef = doc(firestore, 'estanque', 'telemetria');
    await setDoc(
      docRef,
      {
        ...data,
        ultimaActualizacion: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (e) {
    console.debug('[Firestore Mirror Sync Notice]:', e);
  }
};

/**
 * Persiste únicamente mediciones reales validadas provenientes del ESP32 + HC-SR04.
 */
export const saveRealTelemetryToFirebase = async (params: {
  distanciaCm: number;
  porcentaje: number | null;
  estadoSensor: string;
  calibrado: boolean;
  alerta: string;
  deviceId: string;
}): Promise<boolean> => {
  try {
    const tankRef = ref(rtdb, ESTANQUE_REF_PATH);
    const payload: EstanqueRtdbData = {
      nivelAgua: params.porcentaje,
      distanciaCm: params.distanciaCm,
      estadoSensor: params.estadoSensor,
      calibrado: params.calibrado,
      estadoBomba: false,
      alerta: params.alerta,
      deviceId: params.deviceId,
      fuente: 'esp32-hc-sr04',
      ultimaActualizacion: new Date().toISOString(),
    };
    await update(tankRef, payload);
    void syncToFirestore(payload);
    return true;
  } catch (err) {
    console.warn('[Firebase RTDB saveRealTelemetry Warning]:', err);
    return false;
  }
};

export const updateTankAlert = async (alerta: string): Promise<boolean> => {
  try {
    const tankRef = ref(rtdb, ESTANQUE_REF_PATH);
    await update(tankRef, {
      alerta,
      ultimaActualizacion: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    console.warn('[Firebase RTDB updateTankAlert Error]:', err);
    return false;
  }
};
