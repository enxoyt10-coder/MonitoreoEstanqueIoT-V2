import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateCalibration,
  calculateWaterLevelPercent,
  classifyWaterAlert,
  calculateLitersFromPercent,
  calculateWaterColumnCm,
  parseEsp32SensorPayload,
} from '../sensorCalculations';
import {
  fetchEsp32Sensor,
  postEsp32Calibration,
  postEsp32LedConfig,
  isValidIpv4,
  HttpTransportFn,
} from '../esp32HttpService';

test('validateCalibration rejects invalid and zero-span inputs', () => {
  assert.equal(validateCalibration(0, 20).valid, false);
  assert.equal(validateCalibration(100, 0).valid, false);
  assert.equal(validateCalibration(-10, 20).valid, false);
  assert.equal(validateCalibration(50, 50).valid, false);
  assert.equal(validateCalibration(50, 60).valid, false);
  assert.equal(validateCalibration(23, 20).valid, false); // span < 5 cm
  assert.equal(validateCalibration(650, 20).valid, false);
  assert.equal(validateCalibration(Number.NaN, 20).valid, false);
  assert.equal(validateCalibration(200, 20).valid, true);
});

test('calculateWaterLevelPercent calculates accurate percentages and clamps boundaries', () => {
  // Vacío = 200 cm, Lleno = 20 cm -> span = 180 cm
  assert.equal(calculateWaterLevelPercent(200, 200, 20), 0);
  assert.equal(calculateWaterLevelPercent(20, 200, 20), 100);
  assert.equal(calculateWaterLevelPercent(110, 200, 20), 50);
  // Clamping fuera de calibración física
  assert.equal(calculateWaterLevelPercent(220, 200, 20), 0);
  assert.equal(calculateWaterLevelPercent(10, 200, 20), 100);
  // Sin calibrar o lectura nula
  assert.equal(calculateWaterLevelPercent(null, 200, 20), null);
  assert.equal(calculateWaterLevelPercent(100, null, 20), null);
});

test('classifyWaterAlert handles decimal boundary thresholds without gaps', () => {
  assert.equal(classifyWaterAlert(null), null);
  assert.equal(classifyWaterAlert(0), 'critical');
  assert.equal(classifyWaterAlert(18.0), 'critical');
  assert.equal(classifyWaterAlert(18.1), 'medium');
  assert.equal(classifyWaterAlert(40.0), 'medium');
  assert.equal(classifyWaterAlert(40.1), 'normal');
  assert.equal(classifyWaterAlert(100), 'normal');
});

test('calculateLitersFromPercent and calculateWaterColumnCm only compute with explicit config', () => {
  assert.equal(calculateLitersFromPercent(50, null), null);
  assert.equal(calculateLitersFromPercent(50, 0), null);
  assert.equal(calculateLitersFromPercent(null, 5000), null);
  assert.equal(calculateLitersFromPercent(50, 2000), 1000);

  assert.equal(calculateWaterColumnCm(null, 200), null);
  assert.equal(calculateWaterColumnCm(50, null), null);
  assert.equal(calculateWaterColumnCm(50, 200), 150);
  assert.equal(calculateWaterColumnCm(220, 200), 0);
});

test('parseEsp32SensorPayload accepts valid calibrated HC-SR04 JSON', () => {
  const res = parseEsp32SensorPayload({
    device: 'ESP32-NODE-01',
    sensor_type: 'HC-SR04',
    sensor_status: 'ok',
    valid: true,
    calibrated: true,
    distance_cm: 128.0,
    empty_distance_cm: 200.0,
    full_distance_cm: 20.0,
    water_level_pct: 40.0,
    alert_level: 'medium',
    led_pin: 2,
    led_enabled: true,
    led_inverted: false,
    duty_255: 77,
    duty_pct: 30,
    relay_pin: 26,
    relay_state: false,
    relay_physical_enabled: false,
    reading_age_ms: 400,
    wifi_connected: true,
    ap_active: false,
    ip: '192.168.1.50',
    rssi: -62,
    uptime_ms: 15000,
  });

  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.sensorStatus, 'ok');
    assert.equal(res.data.distanceCm, 128);
    assert.equal(res.data.waterLevelPercent, 40);
    assert.equal(res.data.dutyPct, 30);
    assert.equal(res.data.relayPhysicalEnabled, false);
  }
});

test('parseEsp32SensorPayload handles uncalibrated sensor (distance without fake percentage)', () => {
  const res = parseEsp32SensorPayload({
    sensor_status: 'uncalibrated',
    valid: true,
    calibrated: false,
    distance_cm: 95.4,
    empty_distance_cm: null,
    full_distance_cm: null,
    water_level_pct: null,
    duty_pct: 0,
  });

  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.sensorStatus, 'uncalibrated');
    assert.equal(res.data.distanceCm, 95.4);
    assert.equal(res.data.waterLevelPercent, null);
    assert.equal(res.data.dutyPct, 0);
  }
});

test('parseEsp32SensorPayload rejects out-of-range HC-SR04 readings and malformed JSON', () => {
  const malformed = parseEsp32SensorPayload('not-an-object');
  assert.equal(malformed.ok, false);

  const missingFields = parseEsp32SensorPayload({ distance_cm: 50 });
  assert.equal(missingFields.ok, false);

  const outOfRange = parseEsp32SensorPayload({
    sensor_status: 'ok',
    valid: true,
    calibrated: true,
    distance_cm: 550, // > 400 cm
    empty_distance_cm: 200,
    full_distance_cm: 20,
  });
  assert.equal(outOfRange.ok, true);
  if (outOfRange.ok) {
    assert.equal(outOfRange.data.valid, false);
    assert.equal(outOfRange.data.sensorStatus, 'invalid');
    assert.equal(outOfRange.data.distanceCm, null);
    assert.equal(outOfRange.data.waterLevelPercent, null);
  }
});

test('fetchEsp32Sensor classifies disconnected, timeout, unauthorized, and ok states', async () => {
  assert.equal(isValidIpv4('192.168.1.50'), true);
  assert.equal(isValidIpv4('999.1.1.1'), false);

  // Invalid IP
  const invalidIp = await fetchEsp32Sensor('', 8080);
  assert.equal(invalidIp.success, false);
  assert.equal(invalidIp.connectionStatus, 'disconnected');

  // Timeout
  const timeoutTransport: HttpTransportFn = async () => {
    const err = new Error('The operation was aborted due to timeout');
    err.name = 'AbortError';
    throw err;
  };
  const timeoutRes = await fetchEsp32Sensor('192.168.1.50', 8080, 1500, undefined, timeoutTransport);
  assert.equal(timeoutRes.success, false);
  assert.equal(timeoutRes.connectionStatus, 'timeout');

  // Connection refused
  const refusedTransport: HttpTransportFn = async () => {
    throw new TypeError('Failed to fetch');
  };
  const refusedRes = await fetchEsp32Sensor('192.168.1.50', 8080, 1500, undefined, refusedTransport);
  assert.equal(refusedRes.success, false);
  assert.equal(refusedRes.connectionStatus, 'disconnected');

  // HTTP 401
  const unauthTransport: HttpTransportFn = async () => ({
    ok: false,
    status: 401,
    data: { status: 'error', detail: 'Token inválido' },
  });
  const unauthRes = await fetchEsp32Sensor('192.168.1.50', 8080, 1500, undefined, unauthTransport);
  assert.equal(unauthRes.success, false);
  assert.equal(unauthRes.connectionStatus, 'unauthorized');

  // Sensor no_response
  const noRespTransport: HttpTransportFn = async () => ({
    ok: true,
    status: 200,
    data: {
      sensor_status: 'no_response',
      valid: false,
      calibrated: true,
      distance_cm: null,
      empty_distance_cm: 200,
      full_distance_cm: 20,
      water_level_pct: null,
      duty_pct: 0,
    },
  });
  const noRespRes = await fetchEsp32Sensor('192.168.1.50', 8080, 1500, undefined, noRespTransport);
  assert.equal(noRespRes.success, true);
  assert.equal(noRespRes.data?.sensorStatus, 'no_response');
  assert.equal(noRespRes.data?.waterLevelPercent, null);
  assert.equal(noRespRes.data?.dutyPct, 0);
});

test('postEsp32Calibration & postEsp32LedConfig require token and handle HTTP auth errors', async () => {
  const missingToken = await postEsp32Calibration({
    esp32Ip: '192.168.1.50',
    esp32Port: 8080,
    authToken: '',
    emptyDistanceCm: 200,
    fullDistanceCm: 20,
  });
  assert.equal(missingToken.success, false);
  assert.equal(missingToken.connectionStatus, 'unauthorized');

  const okTransport: HttpTransportFn = async () => ({
    ok: true,
    status: 200,
    data: {
      sensor_status: 'ok',
      valid: true,
      calibrated: true,
      distance_cm: 110,
      empty_distance_cm: 200,
      full_distance_cm: 20,
      water_level_pct: 50,
      duty_pct: 0,
    },
  });
  const calOk = await postEsp32Calibration(
    {
      esp32Ip: '192.168.1.50',
      esp32Port: 8080,
      authToken: 'mi-token-seguro',
      emptyDistanceCm: 200,
      fullDistanceCm: 20,
    },
    2000,
    okTransport
  );
  assert.equal(calOk.success, true);
  assert.equal(calOk.data?.waterLevelPercent, 50);

  const ledOk = await postEsp32LedConfig(
    {
      esp32Ip: '192.168.1.50',
      esp32Port: 8080,
      authToken: 'mi-token-seguro',
      ledEnabled: true,
    },
    2000,
    okTransport
  );
  assert.equal(ledOk.success, true);
});
