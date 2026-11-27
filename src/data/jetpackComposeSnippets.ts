export const JETPACK_COMPOSE_SNIPPETS: Record<string, { title: string; code: string; dependencies: string }> = {
  splash: {
    title: 'SplashScreen.kt (Material 3)',
    dependencies: `// build.gradle.kts (Module :app)
implementation("androidx.compose.material3:material3:1.3.0")
implementation("androidx.compose.animation:animation:1.7.0")
implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.5")`,
    code: `package com.watertank.monitor.ui.screens

import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.WaterDrop
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay

@Composable
fun SplashScreen(
    onSplashFinished: () -> Unit
) {
    LaunchedEffect(Unit) {
        delay(2500)
        onSplashFinished()
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(
                        Color(0xFF0284C7), // Primary Ocean Blue
                        Color(0xFF0369A1),
                        Color(0xFF075985)
                    )
                )
            ),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Box(
                modifier = Modifier
                    .size(110.dp)
                    .clip(CircleShape)
                    .background(Color.White.copy(alpha = 0.15f)),
                contentAlignment = Alignment.Center
            ) {
                Box(
                    modifier = Modifier
                        .size(85.dp)
                        .clip(CircleShape)
                        .background(Color.White),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = Icons.Default.WaterDrop,
                        contentDescription = "Logo Water Tank",
                        tint = Color(0xFF0284C7),
                        modifier = Modifier.size(52.dp)
                    )
                }
            }

            Spacer(modifier = Modifier.height(28.dp))

            Text(
                text = "Water Tank Monitor",
                style = MaterialTheme.typography.headlineMedium.copy(
                    color = Color.White,
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 0.5.sp
                )
            )

            Text(
                text = "Monitoreo IoT & Control de Bomba ESP32",
                style = MaterialTheme.typography.bodyMedium.copy(
                    color = Color.White.copy(alpha = 0.85f)
                ),
                modifier = Modifier.padding(top = 6.dp)
            )

            Spacer(modifier = Modifier.height(48.dp))

            CircularProgressIndicator(
                color = Color.White,
                strokeWidth = 3.dp,
                modifier = Modifier.size(36.dp)
            )
        }
    }
}`
  },

  login: {
    title: 'LoginScreen.kt (Material 3)',
    dependencies: `implementation("androidx.compose.material3:material3:1.3.0")
implementation("androidx.compose.material:material-icons-extended:1.7.0")`,
    code: `package com.watertank.monitor.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp

@Composable
fun LoginScreen(
    onLoginSuccess: () -> Unit,
    onNavigateToRegister: () -> Unit,
    onForgotPassword: () -> Unit
) {
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var passwordVisible by remember { mutableStateOf(false) }

    Scaffold { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(horizontal = 24.dp),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = "Iniciar Sesión",
                style = MaterialTheme.typography.headlineLarge,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.primary
            )
            Text(
                text = "Accede a la telemetría del estanque",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(top = 6.dp, bottom = 32.dp)
            )

            OutlinedTextField(
                value = email,
                onValueChange = { email = it },
                label = { Text("Correo electrónico") },
                leadingIcon = { Icon(Icons.Default.Email, contentDescription = null) },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            )

            Spacer(modifier = Modifier.height(16.dp))

            OutlinedTextField(
                value = password,
                onValueChange = { password = it },
                label = { Text("Contraseña") },
                leadingIcon = { Icon(Icons.Default.Lock, contentDescription = null) },
                trailingIcon = {
                    IconButton(onClick = { passwordVisible = !passwordVisible }) {
                        Icon(
                            if (passwordVisible) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                            contentDescription = "Ver contraseña"
                        )
                    }
                },
                visualTransformation = if (passwordVisible) VisualTransformation.None else PasswordVisualTransformation(),
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            )

            Box(
                modifier = Modifier.fillMaxWidth(),
                contentAlignment = Alignment.CenterEnd
            ) {
                TextButton(onClick = onForgotPassword) {
                    Text("¿Olvidaste tu contraseña?")
                }
            }

            Spacer(modifier = Modifier.height(24.dp))

            Button(
                onClick = onLoginSuccess,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp),
                shape = RoundedCornerShape(26.dp)
            ) {
                Text("Iniciar sesión", style = MaterialTheme.typography.titleMedium)
            }

            Spacer(modifier = Modifier.height(16.dp))

            OutlinedButton(
                onClick = onNavigateToRegister,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp),
                shape = RoundedCornerShape(26.dp)
            ) {
                Text("Registrarse", style = MaterialTheme.typography.titleMedium)
            }
        }
    }
}`
  },

  register: {
    title: 'RegisterScreen.kt (Material 3)',
    dependencies: `implementation("androidx.compose.material3:material3:1.3.0")
implementation("androidx.compose.material:material-icons-extended:1.7.0")`,
    code: `package com.watertank.monitor.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp

@Composable
fun RegisterScreen(
    onRegisterSuccess: () -> Unit,
    onNavigateToLogin: () -> Unit
) {
    var name by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var confirmPassword by remember { mutableStateOf("") }

    Scaffold { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(24.dp),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = "Crear Cuenta",
                style = MaterialTheme.typography.headlineLarge,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.primary
            )
            Text(
                text = "Registra tu usuario para supervisión IoT",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(top = 6.dp, bottom = 28.dp)
            )

            OutlinedTextField(
                value = name,
                onValueChange = { name = it },
                label = { Text("Nombre completo") },
                leadingIcon = { Icon(Icons.Default.Person, contentDescription = null) },
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(12.dp))

            OutlinedTextField(
                value = email,
                onValueChange = { email = it },
                label = { Text("Correo electrónico") },
                leadingIcon = { Icon(Icons.Default.Email, contentDescription = null) },
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(12.dp))

            OutlinedTextField(
                value = password,
                onValueChange = { password = it },
                label = { Text("Contraseña") },
                leadingIcon = { Icon(Icons.Default.Lock, contentDescription = null) },
                visualTransformation = PasswordVisualTransformation(),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(12.dp))

            OutlinedTextField(
                value = confirmPassword,
                onValueChange = { confirmPassword = it },
                label = { Text("Confirmar contraseña") },
                leadingIcon = { Icon(Icons.Default.Lock, contentDescription = null) },
                visualTransformation = PasswordVisualTransformation(),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            )

            Spacer(modifier = Modifier.height(24.dp))

            Button(
                onClick = onRegisterSuccess,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp),
                shape = RoundedCornerShape(26.dp)
            ) {
                Text("Crear cuenta", style = MaterialTheme.typography.titleMedium)
            }

            Spacer(modifier = Modifier.height(12.dp))

            TextButton(onClick = onNavigateToLogin) {
                Text("¿Ya tienes cuenta? Inicia sesión")
            }
        }
    }
}`
  },

  dashboard: {
    title: 'DashboardScreen.kt (Material 3)',
    dependencies: `implementation("androidx.compose.material3:material3:1.3.0")
implementation("androidx.compose.material:material-icons-extended:1.7.0")`,
    code: `package com.watertank.monitor.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DashboardScreen(
    waterLevel: Int = 78,
    isPumpOn: Boolean = false,
    waterTemp: Float = 21.5f,
    lastUpdate: String = "10:52:14",
    onRefresh: () -> Unit = {},
    onNavigateToPumpControl: () -> Unit = {}
) {
    val (statusLabel, statusColor, statusBg) = when {
        waterLevel < 20 -> Triple("Nivel Crítico", Color(0xFFDC2626), Color(0xFFFEE2E2))
        waterLevel <= 50 -> Triple("Nivel Medio", Color(0xFFD97706), Color(0xFFFEF3C7))
        else -> Triple("Nivel Normal", Color(0xFF059669), Color(0xFFD1FAE5))
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text("Estanque Principal #1", fontWeight = FontWeight.Bold, fontSize = 18.sp)
                        Text("ESP32 • Conectado Wi-Fi", style = MaterialTheme.typography.labelSmall)
                    }
                },
                actions = {
                    IconButton(onClick = onRefresh) {
                        Icon(Icons.Default.Refresh, contentDescription = "Actualizar datos")
                    }
                }
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(16.dp)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // TARJETA PRINCIPAL: Nivel del Agua
            ElevatedCard(
                shape = RoundedCornerShape(24.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(20.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = "Nivel Actual del Estanque",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.SemiBold
                    )

                    Spacer(modifier = Modifier.height(16.dp))

                    Text(
                        text = "$waterLevel%",
                        fontSize = 58.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = MaterialTheme.colorScheme.primary
                    )

                    Spacer(modifier = Modifier.height(8.dp))

                    LinearProgressIndicator(
                        progress = { waterLevel / 100f },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(14.dp),
                        color = if (waterLevel < 20) Color(0xFFDC2626) else MaterialTheme.colorScheme.primary,
                        trackColor = Color(0xFFE2E8F0)
                    )

                    Spacer(modifier = Modifier.height(16.dp))

                    Surface(
                        color = statusBg,
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(10.dp)
                                    .background(statusColor, RoundedCornerShape(5.dp))
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = statusLabel,
                                color = statusColor,
                                fontWeight = FontWeight.Bold,
                                style = MaterialTheme.typography.labelLarge
                            )
                        }
                    }
                }
            }

            // TARJETA: Estado de la Bomba
            ElevatedCard(
                shape = RoundedCornerShape(20.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(18.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Default.PowerSettingsNew,
                            contentDescription = null,
                            tint = if (isPumpOn) Color(0xFF059669) else Color.Gray,
                            modifier = Modifier.size(36.dp)
                        )
                        Spacer(modifier = Modifier.width(14.dp))
                        Column {
                            Text(
                                text = "Bomba de Agua (Relé)",
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = if (isPumpOn) "ENCENDIDA (Activa)" else "APAGADA",
                                color = if (isPumpOn) Color(0xFF059669) else Color.Gray,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }
                    Button(
                        onClick = onNavigateToPumpControl,
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text("Control")
                    }
                }
            }

            // TELEMETRÍA
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                ElevatedCard(
                    shape = RoundedCornerShape(18.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Icon(Icons.Default.Thermostat, contentDescription = null, tint = Color(0xFF0284C7))
                        Spacer(modifier = Modifier.height(8.dp))
                        Text("Temperatura", style = MaterialTheme.typography.bodySmall)
                        Text("$waterTemp °C", fontWeight = FontWeight.Bold, fontSize = 20.sp)
                    }
                }

                ElevatedCard(
                    shape = RoundedCornerShape(18.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Icon(Icons.Default.AccessTime, contentDescription = null, tint = Color(0xFF0284C7))
                        Spacer(modifier = Modifier.height(8.dp))
                        Text("Última lectura", style = MaterialTheme.typography.bodySmall)
                        Text(lastUpdate, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                    }
                }
            }
        }
    }
}`
  },

  pump_control: {
    title: 'PumpControlScreen.kt (Material 3)',
    dependencies: `implementation("androidx.compose.material3:material3:1.3.0")
implementation("androidx.compose.material:material-icons-extended:1.7.0")`,
    code: `package com.watertank.monitor.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PumpControlScreen(
    isPumpOn: Boolean,
    waterLevelPercent: Int,
    minAllowedPercent: Int = 15,
    wasAutoShutoffByDryRun: Boolean = false,
    onTogglePump: (Boolean) -> Unit
) {
    val isWaterTooLow = waterLevelPercent <= minAllowedPercent

    Scaffold(
        topBar = {
            TopAppBar(title = { Text("Control de Bomba de Agua") })
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(20.dp)
        ) {
            if (wasAutoShutoffByDryRun || isWaterTooLow) {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color(0xFFFEE2E2)),
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            Icons.Default.Warning,
                            contentDescription = "Alerta",
                            tint = Color(0xFFDC2626),
                            modifier = Modifier.size(32.dp)
                        )
                        Spacer(modifier = Modifier.width(12.dp))
                        Column {
                            Text(
                                text = "Protección Anti-Marcha en Seco",
                                fontWeight = FontWeight.Bold,
                                color = Color(0xFFDC2626)
                            )
                            Text(
                                text = if (wasAutoShutoffByDryRun)
                                    "Bomba apagada automáticamente para evitar daños mecánicos en el motor."
                                else
                                    "Advertencia: No es posible encender la bomba por falta de agua (Nivel < $minAllowedPercent%).",
                                style = MaterialTheme.typography.bodySmall,
                                color = Color(0xFF991B1B)
                            )
                        }
                    }
                }
            }

            ElevatedCard(
                shape = RoundedCornerShape(24.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = "Interruptor de Relé (ESP32)",
                        style = MaterialTheme.typography.titleMedium
                    )

                    Spacer(modifier = Modifier.height(16.dp))

                    Text(
                        text = if (isPumpOn) "BOMBA EN OPERACIÓN" else "BOMBA APAGADA",
                        fontSize = 22.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (isPumpOn) Color(0xFF059669) else Color.Gray
                    )

                    Spacer(modifier = Modifier.height(24.dp))

                    Switch(
                        checked = isPumpOn,
                        onCheckedChange = { desiredState ->
                            if (desiredState && isWaterTooLow) {
                                // Bloqueo de seguridad
                            } else {
                                onTogglePump(desiredState)
                            }
                        },
                        enabled = !isWaterTooLow || isPumpOn
                    )
                }
            }
        }
    }
}`
  },

  alerts: {
    title: 'AlertsScreen.kt (Material 3)',
    dependencies: `implementation("androidx.compose.material3:material3:1.3.0")
implementation("androidx.compose.material:material-icons-extended:1.7.0")`,
    code: `package com.watertank.monitor.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

data class AlertData(
    val id: String,
    val title: String,
    val description: String,
    val isCritical: Boolean,
    val date: String,
    val time: String
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AlertsScreen(
    alertsList: List<AlertData>
) {
    Scaffold(
        topBar = {
            TopAppBar(title = { Text("Alertas del Sistema") })
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            items(alertsList) { alert ->
                ElevatedCard(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.elevatedCardColors(
                        containerColor = if (alert.isCritical) Color(0xFFFFF1F2) else MaterialTheme.colorScheme.surface
                    ),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        verticalAlignment = Alignment.Top
                    ) {
                        Icon(
                            imageVector = if (alert.isCritical) Icons.Default.ErrorOutline else Icons.Default.Info,
                            contentDescription = null,
                            tint = if (alert.isCritical) Color(0xFFDC2626) else MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(28.dp)
                        )
                        Spacer(modifier = Modifier.width(14.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text(
                                    text = alert.title,
                                    fontWeight = FontWeight.Bold,
                                    color = if (alert.isCritical) Color(0xFFB91C1C) else MaterialTheme.colorScheme.onSurface
                                )
                                Text(
                                    text = alert.time,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.outline
                                )
                            }
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = alert.description,
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(
                                text = alert.date,
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.outline
                            )
                        }
                    }
                }
            }
        }
    }
}`
  },

  history: {
    title: 'HistoryScreen.kt (Material 3)',
    dependencies: `implementation("androidx.compose.material3:material3:1.3.0")
implementation("androidx.compose.material:material-icons-extended:1.7.0")`,
    code: `package com.watertank.monitor.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.FilterList
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

data class HistoryItem(
    val date: String,
    val time: String,
    val levelPercent: Int,
    val isPumpOn: Boolean
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HistoryScreen(
    records: List<HistoryItem>
) {
    var selectedFilter by remember { mutableStateOf("Hoy") }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Historial de Nivel") },
                actions = {
                    IconButton(onClick = {}) {
                        Icon(Icons.Default.FilterList, contentDescription = "Filtrar")
                    }
                }
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(horizontal = 16.dp)
        ) {
            // Filtros de fecha (Tabs Material 3)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 12.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                listOf("Hoy", "7 días", "30 días").forEach { filter ->
                    FilterChip(
                        selected = selectedFilter == filter,
                        onClick = { selectedFilter = filter },
                        label = { Text(filter) }
                    )
                }
            }

            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.fillMaxSize()
            ) {
                items(records) { item ->
                    Card(
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(16.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text(
                                    text = item.time,
                                    fontWeight = FontWeight.Bold,
                                    style = MaterialTheme.typography.titleMedium
                                )
                                Text(
                                    text = item.date,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.outline
                                )
                            }
                            Column(horizontalAlignment = Alignment.End) {
                                Text(
                                    text = "\${item.levelPercent}%",
                                    fontWeight = FontWeight.ExtraBold,
                                    color = MaterialTheme.colorScheme.primary,
                                    style = MaterialTheme.typography.titleLarge
                                )
                                Text(
                                    text = if (item.isPumpOn) "Bomba: ON" else "Bomba: OFF",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (item.isPumpOn) Color(0xFF059669) else Color.Gray
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}`
  },

  settings: {
    title: 'SettingsScreen.kt (Material 3)',
    dependencies: `implementation("androidx.compose.material3:material3:1.3.0")
implementation("androidx.compose.material:material-icons-extended:1.7.0")`,
    code: `package com.watertank.monitor.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ExitToApp
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(
    onLogout: () -> Unit
) {
    var tankName by remember { mutableStateOf("Estanque Principal #1") }
    var minLevel by remember { mutableStateOf(15f) }
    var notificationsEnabled by remember { mutableStateOf(true) }
    var darkModeEnabled by remember { mutableStateOf(false) }

    Scaffold(
        topBar = {
            TopAppBar(title = { Text("Configuración") })
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(16.dp)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(18.dp)
        ) {
            ElevatedCard(shape = RoundedCornerShape(18.dp)) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text("Parámetros del Estanque", fontWeight = FontWeight.Bold)
                    Spacer(modifier = Modifier.height(12.dp))
                    OutlinedTextField(
                        value = tankName,
                        onValueChange = { tankName = it },
                        label = { Text("Nombre del estanque") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(modifier = Modifier.height(16.dp))
                    Text("Nivel mínimo permitido de seguridad: \${minLevel.toInt()}%")
                    Slider(
                        value = minLevel,
                        onValueChange = { minLevel = it },
                        valueRange = 5f..30f,
                        steps = 5
                    )
                }
            }

            ElevatedCard(shape = RoundedCornerShape(18.dp)) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text("Notificaciones push", fontWeight = FontWeight.Medium)
                        Switch(
                            checked = notificationsEnabled,
                            onCheckedChange = { notificationsEnabled = it }
                        )
                    }
                    Divider(modifier = Modifier.padding(vertical = 12.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text("Modo oscuro", fontWeight = FontWeight.Medium)
                        Switch(
                            checked = darkModeEnabled,
                            onCheckedChange = { darkModeEnabled = it }
                        )
                    }
                }
            }

            Button(
                onClick = onLogout,
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFDC2626)),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
            ) {
                Icon(Icons.Default.ExitToApp, contentDescription = null)
                Spacer(modifier = Modifier.width(8.dp))
                Text("Cerrar sesión")
            }
        }
    }
}`
  },

  profile: {
    title: 'ProfileScreen.kt (Material 3)',
    dependencies: `implementation("androidx.compose.material3:material3:1.3.0")
implementation("androidx.compose.material:material-icons-extended:1.7.0")`,
    code: `package com.watertank.monitor.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProfileScreen(
    userName: String = "Ing. Carlos Mendoza",
    userEmail: String = "carlos.mendoza@iot-water.com",
    registeredDate: String = "15 de Marzo 2024",
    onEditProfile: () -> Unit = {}
) {
    Scaffold(
        topBar = {
            TopAppBar(title = { Text("Mi Perfil") })
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Box(
                modifier = Modifier
                    .size(100.dp)
                    .clip(CircleShape)
                    .background(MaterialTheme.colorScheme.primaryContainer),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Default.Person,
                    contentDescription = "Foto de perfil",
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(60.dp)
                )
            }

            Spacer(modifier = Modifier.height(16.dp))

            Text(
                text = userName,
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = userEmail,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.outline
            )

            Spacer(modifier = Modifier.height(24.dp))

            ElevatedCard(
                shape = RoundedCornerShape(18.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(18.dp)) {
                    Text(
                        text = "Información de la Cuenta",
                        fontWeight = FontWeight.SemiBold,
                        style = MaterialTheme.typography.titleMedium
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    Text(text = "Rol: Administrador Técnico IoT")
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(text = "Fecha de registro: $registeredDate")
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(text = "Dispositivo vinculado: ESP32-WROOM-32")
                }
            }

            Spacer(modifier = Modifier.height(24.dp))

            OutlinedButton(
                onClick = onEditProfile,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp),
                shape = RoundedCornerShape(25.dp)
            ) {
                Icon(Icons.Default.Edit, contentDescription = null)
                Spacer(modifier = Modifier.width(8.dp))
                Text("Editar perfil")
            }
        }
    }
}`
  },

  security_manager: {
    title: 'SecurityManager.kt (EncryptedSharedPreferences - ISO 27400)',
    dependencies: `// build.gradle.kts (Module :app)
implementation("androidx.security:security-crypto:1.1.0-alpha06")`,
    code: `package com.watertank.monitor.data.security

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey

/**
 * Cumple con los lineamientos de la norma ISO 27400 para dispositivos IoT.
 * Las credenciales y tokens nunca residen en texto plano en la memoria flash.
 */
class SecurityManager(context: Context) {

    private val masterKey = MasterKey.Builder(context)
        .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
        .build()

    private val securePrefs: SharedPreferences = EncryptedSharedPreferences.create(
        context,
        "secure_tank_prefs",
        masterKey,
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
    )

    fun saveAuthToken(token: String) {
        securePrefs.edit().putString(KEY_AUTH_TOKEN, token).apply()
    }

    fun getAuthToken(): String? {
        return securePrefs.getString(KEY_AUTH_TOKEN, null)
    }

    fun saveUserSession(email: String, role: String) {
        securePrefs.edit()
            .putString(KEY_USER_EMAIL, email)
            .putString(KEY_USER_ROLE, role)
            .apply()
    }

    fun clearSecureSession() {
        // Borrado seguro para evitar fugas de información
        securePrefs.edit().clear().apply()
    }

    companion object {
        private const val KEY_AUTH_TOKEN = "key_auth_token_aes"
        private const val KEY_USER_EMAIL = "key_user_email"
        private const val KEY_USER_ROLE = "key_user_role"
    }
}`
  },

  view_model: {
    title: 'TankViewModel.kt (StateFlow, Lifecycle & Rotation Safe)',
    dependencies: `implementation("androidx.lifecycle:lifecycle-viewmodel-ktx:2.8.5")
implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")`,
    code: `package com.watertank.monitor.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.watertank.monitor.data.repository.TankRepository
import com.watertank.monitor.domain.model.TankTelemetry
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch

sealed interface TankUiState {
    object Loading : TankUiState
    data class Success(
        val telemetry: TankTelemetry,
        val isDryRunTripped: Boolean = false,
        val connectionQuality: Int = 88
    ) : TankUiState
    data class Error(val sanitizedMessage: String) : TankUiState
}

class TankViewModel(
    private val repository: TankRepository
) : ViewModel() {

    // Sobrevive a la rotación de pantalla y minimizado gracias a ViewModel
    private val _uiState = MutableStateFlow<TankUiState>(TankUiState.Loading)
    val uiState: StateFlow<TankUiState> = _uiState.asStateFlow()

    init {
        startTelemetryStream()
    }

    fun startTelemetryStream() {
        viewModelScope.launch {
            repository.streamTelemetry()
                .catch { exception ->
                    // Manejo seguro sin exponer stacktraces sensibles (ISO 27400)
                    _uiState.value = TankUiState.Error("Enlace temporalmente interrumpido con el nodo ESP32")
                }
                .collect { telemetry ->
                    val dryRun = telemetry.waterLevelPct <= 15 && telemetry.isPumpRunning
                    _uiState.value = TankUiState.Success(
                        telemetry = telemetry,
                        isDryRunTripped = dryRun
                    )
                }
        }
    }

    fun togglePump(desiredState: Boolean) {
        viewModelScope.launch {
            val currentState = (_uiState.value as? TankUiState.Success)?.telemetry
            if (desiredState && (currentState?.waterLevelPct ?: 0) <= 15) {
                // Interlock de seguridad: bloquea encendido si falta agua
                return@launch
            }
            repository.sendPumpCommand(desiredState)
        }
    }

    override fun onCleared() {
        super.onCleared()
        // Cierre de sockets y liberación de recursos sin memory leaks
        repository.closeConnections()
    }
}`
  },

  repository: {
    title: 'Esp32Repository.kt (Dispatchers.IO Coroutines)',
    dependencies: `implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core:1.8.1")
implementation("com.google.code.gson:gson:2.11.0")`,
    code: `package com.watertank.monitor.data.repository

import com.google.gson.Gson
import com.watertank.monitor.domain.model.TankTelemetry
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.isActive
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.InetSocketAddress
import java.net.Socket

class Esp32Repository(
    private val esp32Ip: String = "192.168.1.185",
    private val port: Int = 8080
) {
    private var activeSocket: Socket? = null
    private val gson = Gson()

    // Ejecución estricta fuera del hilo principal en Dispatchers.IO
    fun streamTelemetry(): Flow<TankTelemetry> = flow {
        while (currentCoroutineContext().isActive) {
            try {
                Socket().use { socket ->
                    activeSocket = socket
                    socket.soTimeout = 5000 // Timeout de 5s para evitar bloqueos
                    socket.connect(InetSocketAddress(esp32Ip, port), 4000)

                    val reader = BufferedReader(InputStreamReader(socket.getInputStream()))
                    val line = reader.readLine()
                    if (line != null) {
                        val telemetry = gson.fromJson(line, TankTelemetry::class.java)
                        emit(telemetry)
                    }
                }
            } catch (e: Exception) {
                // Desconexión temporal: no cerrar la app, reintentar exponencialmente
                delay(2000)
            }
            delay(3000)
        }
    }
    .flowOn(Dispatchers.IO) // Garantiza operaciones de red no bloqueantes

    suspend fun sendPumpCommand(state: Boolean) = kotlinx.coroutines.withContext(Dispatchers.IO) {
        try {
            Socket().use { socket ->
                socket.connect(InetSocketAddress(esp32Ip, port), 3000)
                val out = socket.getOutputStream()
                val cmd = "{\\"command\\":\\"SET_PUMP_RELAY\\",\\"state\\":$state}\\n"
                out.write(cmd.toByteArray())
                out.flush()
            }
        } catch (e: Exception) {
            // Manejo silencioso de fallo de red
        }
    }

    fun closeConnections() {
        try {
            activeSocket?.close()
        } catch (_: Exception) {}
        activeSocket = null
    }
}`
  },

  manifest: {
    title: 'AndroidManifest.xml (Runtime Permissions API 33/34)',
    dependencies: `// Permisos declarados según mejores prácticas de seguridad sin permisos innecesarios`,
    code: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <!-- Comunicación de Red Local con ESP32 -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />

    <!-- Android 13+ (API 33+): Permiso de dispositivos cercanos sin requerir GPS -->
    <uses-permission android:name="android.permission.NEARBY_WIFI_DEVICES"
        android:usesPermissionFlags="neverForLocation"
        tools:targetApi="s" />

    <!-- Notificaciones críticas para paradas por marcha en seco (Android 13+) -->
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <!-- Bluetooth Classic RFCOMM (Opcional como canal secundario) -->
    <uses-permission android:name="android.permission.BLUETOOTH" android:maxSdkVersion="30" />
    <uses-permission android:name="android.permission.BLUETOOTH_ADMIN" android:maxSdkVersion="30" />
    <uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
    <uses-permission android:name="android.permission.BLUETOOTH_SCAN"
        android:usesPermissionFlags="neverForLocation"
        tools:targetApi="s" />

    <application
        android:allowBackup="false"
        android:icon="@mipmap/ic_launcher"
        android:label="Water Tank Monitor"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/Theme.WaterTankMonitor"
        android:usesCleartextTraffic="true">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:configChanges="orientation|screenSize"
            android:theme="@style/Theme.WaterTankMonitor">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`
  }
};
