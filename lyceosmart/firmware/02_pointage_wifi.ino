/*
 * LycéoSmart — ÉTAPE 3 : pointage RFID envoyé au serveur (Wi-Fi)
 * -------------------------------------------------------------
 * Quand on scanne un badge, l'ESP32 envoie son UID au backend LycéoSmart
 * via HTTP. La présence apparaît alors EN DIRECT dans le tableau de bord.
 *
 * Carte   : ESP32 Dev Module
 * Biblios : MFRC522 (déjà installée à l'étape 2). WiFi et HTTPClient sont
 *           inclus avec le support ESP32 (rien à installer).
 *
 * ⚙️ À PERSONNALISER ci-dessous : WIFI_SSID, WIFI_PASSWORD, SERVER_IP, DEVICE_KEY
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>

// ====== À MODIFIER ======
const char* WIFI_SSID     = "TON_WIFI";
const char* WIFI_PASSWORD = "TON_MOT_DE_PASSE_WIFI";
const char* SERVER_IP     = "192.168.1.15";    // IP de ton PC (ipconfig)
const int   SERVER_PORT   = 4100;              // port du backend en développement
const char* DEVICE_KEY    = "borne-dev-key";   // = DEVICE_API_KEY du serveur
const char* POINT_ACCES_ID = "1";              // id du point d'accès de cette borne
// =========================

#define SS_PIN  5
#define RST_PIN 22
MFRC522 rfid(SS_PIN, RST_PIN);

void connectWifi() {
  Serial.print("Connexion WiFi");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi connecte ! IP borne : " + WiFi.localIP().toString());
}

String uidToHex() {
  String s = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) s += "0";
    s += String(rfid.uid.uidByte[i], HEX);
  }
  s.toUpperCase();
  return s;
}

// Envoie le pointage au backend. Retourne le code HTTP (201 = OK).
int envoyerPointage(const String& badgeUid) {
  if (WiFi.status() != WL_CONNECTED) connectWifi();

  HTTPClient http;
  String url = String("http://") + SERVER_IP + ":" + SERVER_PORT + "/api/pointage";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Key", DEVICE_KEY);

  String body = String("{\"badgeUid\":\"") + badgeUid +
                "\",\"pointAccesId\":\"" + POINT_ACCES_ID +
                "\",\"type\":\"ARRIVEE\"}";

  int code = http.POST(body);
  Serial.print("  -> Reponse serveur : ");
  Serial.println(code);
  if (code > 0) Serial.println("  " + http.getString());
  http.end();
  return code;
}

void setup() {
  Serial.begin(115200);
  delay(500);
  SPI.begin();
  rfid.PCD_Init();
  connectWifi();
  Serial.println("Pret. Approchez un badge...");
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) connectWifi();

  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) {
    delay(100);
    return;
  }

  String uid = uidToHex();
  Serial.println("Badge : " + uid + " -> envoi du pointage...");
  envoyerPointage(uid);

  rfid.PICC_HaltA();
  delay(2000);   // anti-rebond
}
