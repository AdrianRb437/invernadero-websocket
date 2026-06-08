#include <WiFi.h>
#include <WebSocketsClient.h>
#include <ArduinoJson.h>
#include "DHT.h"
#include <ESP32Servo.h>

// =========================
// CONFIGURA TU RED WIFI
// =========================
const char* WIFI_SSID = "Invernadero";
const char* WIFI_PASSWORD = "TU_PASSWORD";

// IP de la computadora donde corres Flask.
// Ejemplo: "192.168.1.70"
const char* SERVER_HOST = "192.168.1.70";
const uint16_t SERVER_PORT = 5000;
const char* SERVER_PATH = "/ws/esp32";

WebSocketsClient webSocket;

// =========================
// DHT11
// =========================
#define DHTTYPE DHT11
#define DHTPIN1 25
#define DHTPIN2 26
#define DHTPIN3 27

DHT dht1(DHTPIN1, DHTTYPE);
DHT dht2(DHTPIN2, DHTTYPE);
DHT dht3(DHTPIN3, DHTTYPE);

// =========================
// SERVOS
// =========================
Servo servo1, servo2, servo3, servo4;
#define SERVO1 18
#define SERVO2 19
#define SERVO3 21
#define SERVO4 22

// =========================
// SENSORES ANALÓGICOS
// =========================
#define SOIL1 34
#define SOIL2 35
#define SOIL3 32
#define MQ5_PIN 33

float temp1, hum1, temp2, hum2, temp3, hum3;
int soil1, soil2, soil3, mq5Value;

bool ventanaManual = false;
bool ventanasAbiertas = false;

unsigned long lastSend = 0;
const unsigned long SEND_INTERVAL = 2000;

void abrirVentanas() {
  if (ventanasAbiertas) return;

  servo1.write(90);
  servo2.write(90);
  servo3.write(90);
  servo4.write(90);
  ventanasAbiertas = true;
}

void cerrarVentanas() {
  if (!ventanasAbiertas) return;

  servo1.write(0);
  servo2.write(0);
  servo3.write(0);
  servo4.write(0);
  ventanasAbiertas = false;
}

void leerSensores() {
  temp1 = dht1.readTemperature();
  hum1 = dht1.readHumidity();

  temp2 = dht2.readTemperature();
  hum2 = dht2.readHumidity();

  temp3 = dht3.readTemperature();
  hum3 = dht3.readHumidity();

  soil1 = analogRead(SOIL1);
  soil2 = analogRead(SOIL2);
  soil3 = analogRead(SOIL3);
  mq5Value = analogRead(MQ5_PIN);
}

void agregarFloat(JsonDocument &doc, const char* key, float value) {
  if (isnan(value)) {
    doc[key] = nullptr;
  } else {
    doc[key] = value;
  }
}

void enviarDatos() {
  StaticJsonDocument<512> doc;

  doc["type"] = "sensor_data";

  agregarFloat(doc, "temp1", temp1);
  agregarFloat(doc, "hum1", hum1);
  agregarFloat(doc, "temp2", temp2);
  agregarFloat(doc, "hum2", hum2);
  agregarFloat(doc, "temp3", temp3);
  agregarFloat(doc, "hum3", hum3);

  doc["soil1"] = soil1;
  doc["soil2"] = soil2;
  doc["soil3"] = soil3;
  doc["mq5"] = mq5Value;

  doc["ventanaManual"] = ventanaManual;
  doc["ventanasAbiertas"] = ventanasAbiertas;

  String json;
  serializeJson(doc, json);
  webSocket.sendTXT(json);

  Serial.println("Enviado al servidor:");
  Serial.println(json);
}

void procesarComando(const String &payload) {
  StaticJsonDocument<256> doc;
  DeserializationError error = deserializeJson(doc, payload);

  if (error) {
    Serial.println("Error leyendo JSON recibido");
    return;
  }

  const char* type = doc["type"];
  const char* cmd = doc["cmd"];

  if (!type || !cmd) return;

  if (String(type) == "command") {
    if (String(cmd) == "abrir") {
      abrirVentanas();
      ventanaManual = true;
      enviarDatos();
    }

    if (String(cmd) == "cerrar") {
      cerrarVentanas();
      ventanaManual = true;
      enviarDatos();
    }
  }
}

void webSocketEvent(WStype_t type, uint8_t * payload, size_t length) {
  switch(type) {
    case WStype_DISCONNECTED:
      Serial.println("WebSocket desconectado");
      break;

    case WStype_CONNECTED:
      Serial.println("WebSocket conectado al servidor Flask");
      enviarDatos();
      break;

    case WStype_TEXT:
      Serial.print("Mensaje recibido: ");
      Serial.println((char*)payload);
      procesarComando(String((char*)payload));
      break;

    default:
      break;
  }
}

void conectarWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  Serial.print("Conectando a WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println();
  Serial.print("WiFi conectado. IP ESP32: ");
  Serial.println(WiFi.localIP());
}

void setup() {
  Serial.begin(115200);
  delay(1000);

  dht1.begin();
  dht2.begin();
  dht3.begin();

  servo1.setPeriodHertz(50);
  servo2.setPeriodHertz(50);
  servo3.setPeriodHertz(50);
  servo4.setPeriodHertz(50);

  servo1.attach(SERVO1, 500, 2400);
  servo2.attach(SERVO2, 500, 2400);
  servo3.attach(SERVO3, 500, 2400);
  servo4.attach(SERVO4, 500, 2400);

  cerrarVentanas();

  conectarWiFi();

  webSocket.begin(SERVER_HOST, SERVER_PORT, SERVER_PATH);
  webSocket.onEvent(webSocketEvent);
  webSocket.setReconnectInterval(3000);

  Serial.println("Sistema ESP32 listo");
}

void loop() {
  webSocket.loop();

  if (millis() - lastSend >= SEND_INTERVAL) {
    lastSend = millis();
    leerSensores();
    enviarDatos();
  }
}
