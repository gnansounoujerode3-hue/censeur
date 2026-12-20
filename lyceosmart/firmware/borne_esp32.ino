/*
 * LycéoSmart — exemple de borne RFID pour ESP32 + lecteur RC522.
 * Lit un badge puis publie uniquement son UID pour le pointage en classe.
 * Aucun capteur biométrique n'est utilisé.
 *
 * Dépendances Arduino : WiFi, PubSubClient, MFRC522.
 * Adapter les identifiants réseau, broker MQTT et pointAccesId à l'installation.
 */

#include <WiFi.h>
#include <PubSubClient.h>
#include <SPI.h>
#include <MFRC522.h>

const char* WIFI_SSID = "VOTRE_WIFI";
const char* WIFI_PASSWORD = "VOTRE_MOT_DE_PASSE";
const char* MQTT_HOST = "192.168.1.10";
const int MQTT_PORT = 1883;
const char* MQTT_TOPIC = "lyceosmart/pointage";
const char* POINT_ACCES_ID = "1";

#define SS_PIN 5
#define RST_PIN 22

MFRC522 rfid(SS_PIN, RST_PIN);
WiFiClient wifiClient;
PubSubClient mqtt(wifiClient);

void connectWifi() {
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) delay(500);
}

void connectMqtt() {
  while (!mqtt.connected()) {
    if (!mqtt.connect("lyceosmart-borne-rfid")) delay(2000);
  }
}

String uidToHex(MFRC522::Uid uid) {
  String uidHex;
  for (byte i = 0; i < uid.size; i++) {
    if (uid.uidByte[i] < 0x10) uidHex += "0";
    uidHex += String(uid.uidByte[i], HEX);
  }
  uidHex.toUpperCase();
  return uidHex;
}

void setup() {
  Serial.begin(115200);
  SPI.begin();
  rfid.PCD_Init();
  connectWifi();
  mqtt.setServer(MQTT_HOST, MQTT_PORT);
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) connectWifi();
  if (!mqtt.connected()) connectMqtt();
  mqtt.loop();

  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) {
    delay(100);
    return;
  }

  const String badgeUid = uidToHex(rfid.uid);
  const String payload = String("{\"badgeUid\":\"") + badgeUid +
    "\",\"pointAccesId\":\"" + POINT_ACCES_ID + "\",\"type\":\"ARRIVEE\"}";
  mqtt.publish(MQTT_TOPIC, payload.c_str());
  Serial.println("Pointage RFID publié : " + payload);

  rfid.PICC_HaltA();
  delay(1500);
}
