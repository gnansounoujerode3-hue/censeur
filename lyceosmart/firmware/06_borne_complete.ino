/*
 * LycéoSmart — ÉTAPE 4C : BORNE COMPLÈTE (RFID + empreinte + Wi-Fi)
 * ----------------------------------------------------------------
 * Déroulé d'un pointage :
 *   1) L'élève passe son badge      -> le RC522 lit l'UID
 *   2) La borne demande l'empreinte -> le FPM10A vérifie le doigt
 *   3) Si l'empreinte est reconnue  -> pointage envoyé au serveur
 *                                       (biometrie = true)
 *      Sinon (pas d'empreinte/erreur) -> pointage badge seul
 *                                       (biometrie = false)  [configurable]
 *
 * Matériel : ESP32 + RC522 (SPI) + FPM10A (UART2)
 * Biblios  : MFRC522, Adafruit Fingerprint Sensor Library
 *
 * Branchements :
 *   RC522  : SDA->5 SCK->18 MOSI->23 MISO->19 RST->22 3.3V->3V3 GND->GND
 *   FPM10A : V->3V3 G->GND TX->GPIO16 RX->GPIO17
 *
 * ⚠️ Moniteur série à 115200 bauds (le capteur, lui, dialogue à 57600 en interne).
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <Adafruit_Fingerprint.h>

// ====== À MODIFIER ======
const char* WIFI_SSID      = "TON_WIFI";
const char* WIFI_PASSWORD  = "TON_MOT_DE_PASSE_WIFI";
const char* SERVER_IP      = "192.168.1.15";    // IP de ton PC (ipconfig)
const int   SERVER_PORT    = 4000;
const char* DEVICE_KEY     = "borne-dev-key";   // = DEVICE_API_KEY du serveur
const char* POINT_ACCES_ID = "1";

// Exiger l'empreinte ? true = badge SANS empreinte refusé (sécurité maximale).
//                       false = badge seul accepté si pas d'empreinte (souple).
const bool  EXIGER_EMPREINTE = false;

// Délai d'attente de l'empreinte après le badge (millisecondes).
const unsigned long DELAI_EMPREINTE = 8000;
// =========================

// --- RFID (SPI) ---
#define SS_PIN  5
#define RST_PIN 22
MFRC522 rfid(SS_PIN, RST_PIN);

// --- Empreinte (UART2 : RX=16, TX=17) ---
HardwareSerial fpSerial(2);
Adafruit_Fingerprint finger = Adafruit_Fingerprint(&fpSerial);

void connectWifi() {
  Serial.print("Connexion WiFi");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  Serial.println("\nWiFi OK - IP borne : " + WiFi.localIP().toString());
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

// Attend une empreinte et tente de la reconnaître.
// Retourne l'ID (>0) si reconnue, -1 si timeout/échec.
int verifierEmpreinte() {
  Serial.println("Pose ton doigt sur le capteur...");
  unsigned long debut = millis();
  while (millis() - debut < DELAI_EMPREINTE) {
    if (finger.getImage() == FINGERPRINT_OK) {
      if (finger.image2Tz() != FINGERPRINT_OK) return -1;
      if (finger.fingerSearch() == FINGERPRINT_OK) {
        Serial.print("✅ Empreinte reconnue (ID #");
        Serial.print(finger.fingerID);
        Serial.print(", confiance ");
        Serial.print(finger.confidence);
        Serial.println(")");
        return finger.fingerID;
      } else {
        Serial.println("❌ Empreinte non reconnue.");
        return -1;
      }
    }
    delay(50);
  }
  Serial.println("⏱️ Pas d'empreinte (delai depasse).");
  return -1;
}

// Envoie le pointage au backend.
void envoyerPointage(const String& badgeUid, bool bio, int empreinteId) {
  if (WiFi.status() != WL_CONNECTED) connectWifi();
  HTTPClient http;
  String url = String("http://") + SERVER_IP + ":" + SERVER_PORT + "/api/pointage";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Key", DEVICE_KEY);

  String body = String("{\"badgeUid\":\"") + badgeUid +
                "\",\"pointAccesId\":\"" + POINT_ACCES_ID +
                "\",\"type\":\"ARRIVEE\",\"biometrie\":" + (bio ? "true" : "false") +
                (empreinteId > 0 ? (",\"empreinteId\":" + String(empreinteId)) : "") +
                "}";

  int code = http.POST(body);
  Serial.print("  -> Serveur : "); Serial.println(code);
  if (code > 0) Serial.println("  " + http.getString());
  http.end();
}

void setup() {
  Serial.begin(115200);
  delay(500);

  // RFID
  SPI.begin();
  rfid.PCD_Init();

  // Empreinte
  fpSerial.begin(57600, SERIAL_8N1, 16, 17);
  delay(100);
  if (finger.verifyPassword()) Serial.println("Capteur d'empreinte OK.");
  else Serial.println("⚠️ Capteur d'empreinte introuvable (verifie TX/RX).");

  connectWifi();
  Serial.println("\n=== Borne prete. Passe un badge. ===");
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) connectWifi();

  // 1) Attendre un badge
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) {
    delay(100);
    return;
  }
  String uid = uidToHex();
  Serial.println("\nBadge : " + uid);

  // 2) Vérifier l'empreinte
  int empreinteId = verifierEmpreinte();
  bool bioOk = (empreinteId > 0);

  // 3) Décider et envoyer
  if (bioOk) {
    envoyerPointage(uid, true, empreinteId);
  } else if (EXIGER_EMPREINTE) {
    Serial.println("⛔ Pointage refuse : empreinte obligatoire non validee.");
  } else {
    Serial.println("➡️ Pointage badge seul (sans empreinte).");
    envoyerPointage(uid, false, -1);
  }

  rfid.PICC_HaltA();
  delay(3000);   // anti-rebond
}
