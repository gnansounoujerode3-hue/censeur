/*
 * LycéoSmart — ÉTAPE 5 : BORNE COMPLÈTE + retour visuel/sonore
 * -----------------------------------------------------------
 * Comme 06_borne_complete.ino, mais avec :
 *   🟢 LED verte  = pointage accepté
 *   🔴 LED rouge  = pointage refusé / erreur
 *   🔊 Buzzer     = 1 bip court (OK) / 3 bips (erreur)
 *
 * Matériel : ESP32 + RC522 + FPM10A + 2 LEDs + buzzer
 * Biblios  : MFRC522, Adafruit Fingerprint Sensor Library
 *
 * Branchements feedback :
 *   LED verte : GPIO25 (+ résistance 220Ω) -> GND
 *   LED rouge : GPIO26 (+ résistance 220Ω) -> GND
 *   Buzzer    : GPIO27 -> GND
 * (RC522 et FPM10A : voir étapes précédentes, inchangés.)
 *
 * ⚠️ Moniteur série à 115200 bauds.
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <Adafruit_Fingerprint.h>

// ====== À MODIFIER ======
const char* WIFI_SSID      = "TON_WIFI";
const char* WIFI_PASSWORD  = "TON_MOT_DE_PASSE_WIFI";
const char* SERVER_IP      = "192.168.1.15";
const int   SERVER_PORT    = 4000;
const char* DEVICE_KEY     = "borne-dev-key";
const char* POINT_ACCES_ID = "1";
const bool  EXIGER_EMPREINTE = false;
const unsigned long DELAI_EMPREINTE = 8000;
// =========================

// --- Broches feedback ---
#define LED_VERTE 25
#define LED_ROUGE 26
#define BUZZER    27

// --- RFID ---
#define SS_PIN  5
#define RST_PIN 22
MFRC522 rfid(SS_PIN, RST_PIN);

// --- Empreinte ---
HardwareSerial fpSerial(2);
Adafruit_Fingerprint finger = Adafruit_Fingerprint(&fpSerial);

// ---------- Retours visuels / sonores ----------
void bip(int duree) { digitalWrite(BUZZER, HIGH); delay(duree); digitalWrite(BUZZER, LOW); }

void feedbackSucces() {
  digitalWrite(LED_VERTE, HIGH);
  bip(150);                       // 1 bip court
  delay(1200);
  digitalWrite(LED_VERTE, LOW);
}

void feedbackErreur() {
  digitalWrite(LED_ROUGE, HIGH);
  for (int i = 0; i < 3; i++) { bip(100); delay(100); }   // 3 bips
  delay(800);
  digitalWrite(LED_ROUGE, LOW);
}

void feedbackAttente() {
  // Petit clignotement vert pour inviter à poser le doigt.
  digitalWrite(LED_VERTE, HIGH); delay(80); digitalWrite(LED_VERTE, LOW);
}

// ---------- Wi-Fi ----------
void connectWifi() {
  Serial.print("Connexion WiFi");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  Serial.println("\nWiFi OK - IP : " + WiFi.localIP().toString());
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

int verifierEmpreinte() {
  Serial.println("Pose ton doigt...");
  feedbackAttente();
  unsigned long debut = millis();
  while (millis() - debut < DELAI_EMPREINTE) {
    if (finger.getImage() == FINGERPRINT_OK) {
      if (finger.image2Tz() != FINGERPRINT_OK) return -1;
      if (finger.fingerSearch() == FINGERPRINT_OK) {
        Serial.print("Empreinte OK (ID #"); Serial.print(finger.fingerID); Serial.println(")");
        return finger.fingerID;
      }
      return -1;
    }
    delay(50);
  }
  return -1;
}

// Envoie le pointage. Retourne true si le serveur a accepté (HTTP 201).
bool envoyerPointage(const String& badgeUid, bool bio, int empreinteId) {
  if (WiFi.status() != WL_CONNECTED) connectWifi();
  HTTPClient http;
  String url = String("http://") + SERVER_IP + ":" + SERVER_PORT + "/api/pointage";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Key", DEVICE_KEY);
  String body = String("{\"badgeUid\":\"") + badgeUid +
                "\",\"pointAccesId\":\"" + POINT_ACCES_ID +
                "\",\"type\":\"ARRIVEE\",\"biometrie\":" + (bio ? "true" : "false") +
                (empreinteId > 0 ? (",\"empreinteId\":" + String(empreinteId)) : "") + "}";
  int code = http.POST(body);
  Serial.print("Serveur : "); Serial.println(code);
  if (code > 0) Serial.println(http.getString());
  http.end();
  return (code == 201);
}

void setup() {
  Serial.begin(115200);
  delay(500);

  pinMode(LED_VERTE, OUTPUT);
  pinMode(LED_ROUGE, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  digitalWrite(LED_VERTE, LOW);
  digitalWrite(LED_ROUGE, LOW);
  digitalWrite(BUZZER, LOW);

  SPI.begin();
  rfid.PCD_Init();

  fpSerial.begin(57600, SERIAL_8N1, 16, 17);
  delay(100);
  if (finger.verifyPassword()) Serial.println("Capteur empreinte OK.");
  else Serial.println("⚠️ Capteur empreinte introuvable (TX/RX ?).");

  connectWifi();

  // Petit test de démarrage : les 2 LEDs + bip pour vérifier le câblage.
  digitalWrite(LED_VERTE, HIGH); digitalWrite(LED_ROUGE, HIGH); bip(120);
  delay(300);
  digitalWrite(LED_VERTE, LOW); digitalWrite(LED_ROUGE, LOW);

  Serial.println("\n=== Borne prete. Passe un badge. ===");
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) connectWifi();

  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) {
    delay(100);
    return;
  }
  String uid = uidToHex();
  Serial.println("\nBadge : " + uid);

  int empreinteId = verifierEmpreinte();
  bool bioOk = (empreinteId > 0);

  bool accepte = false;
  if (bioOk) {
    accepte = envoyerPointage(uid, true, empreinteId);
  } else if (EXIGER_EMPREINTE) {
    Serial.println("Refuse : empreinte obligatoire.");
    accepte = false;
  } else {
    accepte = envoyerPointage(uid, false, -1);
  }

  if (accepte) feedbackSucces(); else feedbackErreur();

  rfid.PICC_HaltA();
  delay(2000);
}
