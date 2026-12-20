/*
 * LycéoSmart — ÉTAPE 4A : test du capteur d'empreinte FPM10A
 * ---------------------------------------------------------
 * But : vérifier que l'ESP32 communique avec le capteur.
 *
 * Carte  : ESP32 Dev Module
 * Biblio : Adafruit Fingerprint Sensor Library (à installer)
 *
 * Branchement FPM10A -> ESP32 :
 *   V->3V3   G->GND   TX->GPIO16 (RX2)   RX->GPIO17 (TX2)
 *
 * ⚠️ Moniteur série à 57600 bauds.
 * ⚠️ Si "Capteur introuvable" : inverse les fils TX et RX.
 */

#include <Adafruit_Fingerprint.h>

// On utilise le 2e port série matériel de l'ESP32 (Serial2) sur GPIO16/17.
HardwareSerial mySerial(2);
Adafruit_Fingerprint finger = Adafruit_Fingerprint(&mySerial);

void setup() {
  Serial.begin(57600);
  delay(500);
  Serial.println("\n=== Test capteur d'empreinte FPM10A ===");

  // 57600 = vitesse de communication du capteur ; RX=16, TX=17.
  mySerial.begin(57600, SERIAL_8N1, 16, 17);
  delay(100);

  if (finger.verifyPassword()) {
    Serial.println("✅ Capteur d'empreinte detecte !");
    finger.getTemplateCount();
    Serial.print("Empreintes deja enregistrees : ");
    Serial.println(finger.templateCount);
  } else {
    Serial.println("❌ Capteur introuvable.");
    Serial.println("   -> Inverse les fils TX et RX, verifie 3.3V/GND.");
  }
}

void loop() {
  // Rien : ce test sert juste à confirmer la détection au démarrage.
}
