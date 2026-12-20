/*
 * LycéoSmart — ÉTAPE 4B : enrôler (apprendre) une empreinte
 * --------------------------------------------------------
 * Enregistre une empreinte dans le capteur, sous un numéro d'ID (1..127).
 *
 * Carte  : ESP32 Dev Module
 * Biblio : Adafruit Fingerprint Sensor Library
 * Branchement : V->3V3  G->GND  TX->GPIO16  RX->GPIO17
 *
 * ⚠️ Moniteur série à 57600 bauds, avec "Nouvelle ligne" activé.
 */

#include <Adafruit_Fingerprint.h>

HardwareSerial mySerial(2);
Adafruit_Fingerprint finger = Adafruit_Fingerprint(&mySerial);

void setup() {
  Serial.begin(57600);
  delay(500);
  mySerial.begin(57600, SERIAL_8N1, 16, 17);
  delay(100);

  if (!finger.verifyPassword()) {
    Serial.println("❌ Capteur introuvable. Verifie le branchement (TX/RX).");
    while (true) delay(1000);
  }
  Serial.println("✅ Capteur pret.");
}

// Lit un numéro d'ID tapé dans le moniteur série.
uint8_t lireId() {
  uint8_t id = 0;
  while (true) {
    while (!Serial.available()) delay(10);
    id = Serial.parseInt();
    if (id > 0 && id < 128) return id;
    Serial.println("ID invalide. Choisis un nombre entre 1 et 127 :");
  }
}

void loop() {
  Serial.println("\n--- Nouvel enrolement ---");
  Serial.println("Entre un numero d'ID (1 a 127) pour cette empreinte :");
  uint8_t id = lireId();
  Serial.print("Enrolement sous l'ID #");
  Serial.println(id);
  if (enroler(id) == FINGERPRINT_OK) {
    Serial.println("✅ Empreinte enregistree !");
  } else {
    Serial.println("❌ Echec, on recommence.");
  }
}

uint8_t enroler(uint8_t id) {
  int p = -1;
  Serial.println("Pose le doigt sur le capteur...");
  while (p != FINGERPRINT_OK) {
    p = finger.getImage();
    if (p == FINGERPRINT_NOFINGER) { delay(50); }
  }
  if (finger.image2Tz(1) != FINGERPRINT_OK) return FINGERPRINT_PACKETRECIEVEERR;

  Serial.println("Retire le doigt...");
  delay(1500);
  while (finger.getImage() != FINGERPRINT_NOFINGER) delay(50);

  Serial.println("Repose le MEME doigt...");
  p = -1;
  while (p != FINGERPRINT_OK) {
    p = finger.getImage();
    if (p == FINGERPRINT_NOFINGER) { delay(50); }
  }
  if (finger.image2Tz(2) != FINGERPRINT_OK) return FINGERPRINT_PACKETRECIEVEERR;

  if (finger.createModel() != FINGERPRINT_OK) {
    Serial.println("Les deux empreintes ne correspondent pas.");
    return FINGERPRINT_PACKETRECIEVEERR;
  }
  return finger.storeModel(id);   // sauvegarde sous le numéro d'ID
}
