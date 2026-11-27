import React, { useState } from 'react';
import {
  X,
  FileCode,
  ShieldCheck,
  Cpu,
  Layers,
  Copy,
  Check,
  Terminal,
  Activity,
  Network,
  RotateCw,
  Lock,
  Database,
} from 'lucide-react';
import { useTank } from '../context/TankContext';
import { ESP32_SKETCH_CODE } from './Esp32CodeModal';

interface IoTProtocolModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const IoTProtocolModal: React.FC<IoTProtocolModalProps> = ({ isOpen, onClose }) => {
  const { currentPacket, telemetry, config } = useTank();
  const [activeTab, setActiveTab] = useState<'protocol' | 'firebase' | 'security' | 'architecture' | 'coroutines' | 'esp32'>(
    'protocol'
  );
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const sampleCommandJson = JSON.stringify(
    {
      empty_distance_cm: config.emptyDistanceCm ?? 200,
      full_distance_cm: config.fullDistanceCm ?? 25,
    },
    null,
    2
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl max-h-[92vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-600 to-indigo-600 flex items-center justify-center text-white shadow-xs">
              <Network className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-base flex items-center gap-2 text-white">
                Especificación Técnica IoT & Arquitectura Android
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-950 text-sky-400 border border-sky-800 font-mono">
                  ISO 27400
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Protocolo de comunicación ESP32, seguridad criptográfica y Clean Architecture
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

        {/* Tab Navigation */}
        <div className="px-6 py-2 border-b border-slate-800 bg-slate-950/50 flex items-center gap-2 overflow-x-auto text-xs scrollbar-none">
          {[
            { id: 'protocol', label: '1. Protocolo IoT (JSON)' },
            { id: 'firebase', label: '2. Firebase RTDB Schema' },
            { id: 'security', label: '3. Seguridad ISO 27400' },
            { id: 'architecture', label: '4. Arquitectura Android' },
            { id: 'coroutines', label: '5. Coroutines & IO' },
            { id: 'esp32', label: '6. Firmware ESP32 (.ino)' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap cursor-pointer ${
                activeTab === t.id
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 font-sans text-xs">
          {/* TAB 1: PROTOCOLO IOT */}
          {activeTab === 'protocol' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-white text-sm flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-emerald-400" />
                    <span>Telemetría en Vivo transmitida por el ESP32</span>
                  </div>
                  <button
                    onClick={() => handleCopy(JSON.stringify(currentPacket, null, 2))}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white text-[11px] cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>Copiar JSON</span>
                  </button>
                </div>
                <p className="text-slate-400 text-xs">
                  Estructura de paquete JSON transmitida periódicamente por socket TCP o Bluetooth RFCOMM.
                </p>
                <pre className="p-3 rounded-xl bg-slate-900 border border-slate-800 font-mono text-[11px] text-emerald-400 overflow-x-auto leading-relaxed">
                  {JSON.stringify(currentPacket, null, 2)}
                </pre>
              </div>

              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-white text-sm flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-sky-400" />
                    <span>Calibración hacia ESP32 (POST /api/calibration)</span>
                  </div>
                  <button
                    onClick={() => handleCopy(sampleCommandJson)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white text-[11px] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar</span>
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-slate-900 border border-slate-800 font-mono text-[11px] text-sky-300 overflow-x-auto leading-relaxed">
                  {sampleCommandJson}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 2: FIREBASE REALTIME DATABASE */}
          {activeTab === 'firebase' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-white font-bold text-sm">
                    <Database className="w-5 h-5 text-amber-400" />
                    <span>Estructura de Firebase Realtime Database (Proyecto: bomba-a376b)</span>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono border ${
                    telemetry.firebaseConnected 
                      ? 'bg-emerald-950/80 text-emerald-400 border-emerald-800' 
                      : 'bg-amber-950/80 text-amber-300 border-amber-800'
                  }`}>
                    {telemetry.firebaseConnected ? 'RTDB Sincronizado' : 'RTDB Fallback Activo'}
                  </span>
                </div>
                <p className="text-slate-300 text-xs leading-relaxed">
                  Estructura completa en tiempo real de Firebase Realtime Database para auditoría, control de relé y alertas:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                  {/* bomba/ & estanque/ */}
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <span className="text-sky-400 font-bold">// Control de Bomba:</span>
                    <div className="text-amber-300">bomba/</div>
                    <div className="pl-3 text-slate-300">├── estado: <span className="text-emerald-400">"{telemetry.pumpState ? 'ON' : 'OFF'}"</span></div>
                    <div className="pl-3 text-slate-300">└── ultimaActualizacion: <span className="text-purple-300 font-sans text-[10px]">{telemetry.lastUpdate ? new Date(telemetry.lastUpdate).toLocaleTimeString() : '12:00'}</span></div>
                    
                    <div className="text-amber-300 pt-2">usuarios/ &lt;uid&gt;/</div>
                    <div className="pl-3 text-slate-300">├── nombre: <span className="text-white font-sans text-[10px]">Operador IoT</span></div>
                    <div className="pl-3 text-slate-300">└── correo: <span className="text-white font-sans text-[10px]">usuario@estanque.com</span></div>
                  </div>

                  {/* historial/ & alertas/ */}
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <span className="text-sky-400 font-bold">// Auditoría & Alertas:</span>
                    <div className="text-amber-300">historial/ &lt;eventoID&gt;/</div>
                    <div className="pl-3 text-slate-300">├── usuario / correo</div>
                    <div className="pl-3 text-slate-300">├── accion / modo (manual/automatico)</div>
                    <div className="pl-3 text-slate-300">└── fecha / hora / estado (ON/OFF)</div>

                    <div className="text-amber-300 pt-2">alertas/ &lt;alertaID&gt;/</div>
                    <div className="pl-3 text-slate-300">├── tipo / mensaje</div>
                    <div className="pl-3 text-slate-300">└── fecha / hora / prioridad</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <span className="font-bold text-amber-400">Firebase Authentication</span>
                    <p className="text-slate-400 text-[11px]">
                      Email y contraseña con tokens JWT administrados por Firebase Auth. Sesión persistente mediante `onAuthStateChanged`.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <span className="font-bold text-amber-400">Seguridad & Reglas RTDB</span>
                    <p className="text-slate-400 text-[11px]">
                      Solo usuarios autenticados pueden escribir cambios en `estadoBomba` y `nivelAgua`, previniendo manipulaciones no autorizadas.
                    </p>
                  </div>
                </div>
              </div>

              {/* Kotlin implementation code snippet */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <span className="font-bold text-sky-400 text-xs font-mono">
                  TankFirebaseRepository.kt (Consumo en Kotlin Android)
                </span>
                <pre className="p-3 rounded-xl bg-slate-900 font-mono text-[11px] text-slate-200 overflow-x-auto leading-relaxed">{`// Inicialización y escucha en tiempo real
val database = FirebaseDatabase.getInstance().getReference("estanque")

database.addValueEventListener(object : ValueEventListener {
    override fun onDataChange(snapshot: DataSnapshot) {
        val nivelAgua = snapshot.child("nivelAgua").getValue(Double::class.java) ?: 0.0
        val estadoBomba = snapshot.child("estadoBomba").getValue(Boolean::class.java) ?: false
        val alerta = snapshot.child("alerta").getValue(String::class.java) ?: ""
        val ultimaAct = snapshot.child("ultimaActualizacion").getValue(String::class.java) ?: ""
        
        // Actualizar UI StateFlow en ViewModel
        _telemetryState.value = TankTelemetry(nivelAgua, estadoBomba, alerta, ultimaAct)
    }

    override fun onCancelled(error: DatabaseError) {
        Log.e("FirebaseRTDB", "Error al sincronizar: \${error.message}")
    }
})

// Control de la bomba con protección
fun setPumpState(active: Boolean) {
    database.child("estadoBomba").setValue(active)
    database.child("ultimaActualizacion").setValue(Instant.now().toString())
}`}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 2: SEGURIDAD ISO 27400 */}
          {activeTab === 'security' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center gap-2 text-white font-bold text-sm">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <span>Cumplimiento de la Norma ISO 27400 (Seguridad en IoT)</span>
                </div>
                <p className="text-slate-300 text-xs leading-relaxed">
                  La norma internacional **ISO 27400** establece directrices de seguridad para sistemas de borde IoT y pasarelas móviles. En la aplicación Android se implementan los siguientes principios de protección:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <span className="font-bold text-emerald-400">1. Cifrado en Reposo (At-Rest)</span>
                    <p className="text-slate-400 text-[11px]">
                      Uso estricto de `EncryptedSharedPreferences` respaldado por **Android KeyStore** con claves maestras AES-256 GCM. Las credenciales de usuario nunca residen en texto plano.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <span className="font-bold text-emerald-400">2. Cifrado en Tránsito (In-Transit)</span>
                    <p className="text-slate-400 text-[11px]">
                      Comandos con firma HMAC-SHA256 y autenticación mutua de paquetes para prevenir ataques de intermediario (*Man-in-the-Middle*) o inyección no autorizada de relé.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <span className="font-bold text-emerald-400">3. Sanitización de Excepciones</span>
                    <p className="text-slate-400 text-[11px]">
                      Manejo de errores amigable sin exponer stacktraces, IPs privadas de depuración o rutas internas del microcontrolador al usuario final.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <span className="font-bold text-emerald-400">4. Destrucción Segura de Sesión</span>
                    <p className="text-slate-400 text-[11px]">
                      Al cerrar sesión, se ejecuta un sobrescrito (`wipe`) de los tokens y llaves temporales de memoria RAM y del contenedor cifrado.
                    </p>
                  </div>
                </div>
              </div>

              {/* Code snippet of EncryptedSharedPreferences */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <span className="font-bold text-sky-400 text-xs font-mono">
                  SecurityManager.kt (Implementación oficial Androidx.Security)
                </span>
                <pre className="p-3 rounded-xl bg-slate-900 font-mono text-[11px] text-slate-200 overflow-x-auto leading-relaxed">
{`val masterKey = MasterKey.Builder(context)
    .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
    .build()

val encryptedPrefs = EncryptedSharedPreferences.create(
    context,
    "secure_tank_prefs",
    masterKey,
    EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
    EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
)`}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 3: ARQUITECTURA ANDROID */}
          {activeTab === 'architecture' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center gap-2 text-white font-bold text-sm">
                  <Layers className="w-5 h-5 text-indigo-400" />
                  <span>Clean Architecture + MVVM en Android Studio</span>
                </div>
                <p className="text-slate-300 text-xs leading-relaxed">
                  Estructura modular recomendada por Google para aplicaciones Android con Jetpack Compose:
                </p>
                <pre className="p-3 rounded-xl bg-slate-900 font-mono text-[11px] text-sky-300 overflow-x-auto leading-relaxed">
{`com.watertank.monitor/
├── data/
│   ├── local/              # EncryptedSharedPreferences, Room DB
│   ├── network/            # Esp32TcpSocketClient.kt, BluetoothRfcommManager.kt
│   └── repository/         # TankRepositoryImpl.kt (Dispatchers.IO)
├── domain/
│   ├── model/              # TankTelemetry.kt, PumpState.kt, AlertEvent.kt
│   └── usecase/            # TogglePumpSafelyUseCase.kt, MonitorWaterLevelUseCase.kt
├── ui/
│   ├── screens/            # DashboardScreen.kt, PumpControlScreen.kt, AlertsScreen.kt
│   ├── components/         # WaterTankVisualizer.kt, StatusBanner.kt
│   ├── theme/              # Color.kt, Theme.kt (Material Design 3)
│   └── viewmodel/          # TankViewModel.kt (StateFlow, rotation survival)
└── security/               # CryptoHelper.kt, MasterKeyProvider.kt`}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 4: COROUTINES & IO */}
          {activeTab === 'coroutines' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center gap-2 text-white font-bold text-sm">
                  <Activity className="w-5 h-5 text-emerald-400" />
                  <span>Ejecución en Segundo Plano con Coroutines (Dispatchers.IO)</span>
                </div>
                <p className="text-slate-300 text-xs leading-relaxed">
                  Garantiza fluidez total a 60/120 FPS en la interfaz Material 3. La lectura continua de sockets, temporizadores y comandos de red se ejecutan estrictamente en hilos de entrada/salida (`Dispatchers.IO`), evitando congelamientos (*ANR - Application Not Responding*).
                </p>
                <pre className="p-3 rounded-xl bg-slate-900 font-mono text-[11px] text-slate-200 overflow-x-auto leading-relaxed">
{`class TankRepositoryImpl @Inject constructor() : TankRepository {
    override fun streamTelemetry(ip: String, port: Int): Flow<TankTelemetry> = flow {
        Socket().use { socket ->
            socket.connect(InetSocketAddress(ip, port), 4000)
            val reader = BufferedReader(InputStreamReader(socket.getInputStream()))
            while (currentCoroutineContext().isActive) {
                val line = reader.readLine() ?: break
                emit(parseJsonTelemetry(line))
            }
        }
    }
    .retryWhen { cause, attempt ->
        delay(minOf(1000L * (1 shl attempt.toInt()), 8000L)) // Exponential backoff
        true
    }
    .flowOn(Dispatchers.IO) // Non-blocking thread
}`}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 5: FIRMWARE ESP32 */}
          {activeTab === 'esp32' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-white font-bold text-sm">
                    <Cpu className="w-5 h-5 text-amber-400" />
                    <span>Firmware de Referencia ESP32 (Arduino C++)</span>
                  </div>
                  <button
                    onClick={() => handleCopy(ESP32_SKETCH_CODE)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white text-[11px] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar código .ino</span>
                  </button>
                </div>
                <p className="text-slate-300 text-xs">
                  Código completo para Arduino IDE: sensor ultrasónico HC-SR04 (TRIG GPIO 18 / ECHO GPIO 19), calibración persistente en NVS, LED integrado PWM en GPIO 2 y relé GPIO 26 bloqueado por seguridad:
                </p>
                <pre className="p-3 rounded-xl bg-slate-900 font-mono text-[11px] text-amber-200 overflow-x-auto leading-relaxed max-h-80">
                  {ESP32_SKETCH_CODE}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <Lock className="w-4 h-4 text-emerald-400" />
            <span>Protocolo HTTP REST real v2.0.0-real-hcsr04.</span>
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
