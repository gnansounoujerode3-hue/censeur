/*
 * LycéoSmart — ÉTAPE 2 : test du lecteur RFID RC522 (sans Wi-Fi)
 * --------------------------------------------------------------
 * But : vérifier que le lecteur fonctionne et afficher l'UID d'un badge
 * dans le moniteur série.
 *
 * Carte   : ESP32 Dev Module
 * Lecteur : RC522 (branché en SPI, voir GUIDE_DEBUTANT.md)
 * Biblio  : MFRC522 (par GithubCommunity) — à installer via le gestionnaire.
 *
 * Branchement RC522 -> ESP32 :
 *   SDA->5  SCK->18  MOSI->23  MISO->19  RST->22  3.3V->3V3  GND->GND
 */

#include <SPI.h>
#include <MFRC522.h>

#define SS_PIN  5    // SDA
#define RST_PIN 22   // RST

MFRC522 rfid(SS_PIN, RST_PIN);

void setup() {
  Serial.begin(115200);
  delay(500);
  SPI.begin();          // SCK=18, MISO=19, MOSI=23 par défaut sur ESP32
  rfid.PCD_Init();
  Serial.println("\n=== Test RFID RC522 ===");
  Serial.println("Approchez un badge du lecteur...");
}

// Transforme l'UID (octets) en texte hexadécimal majuscule, ex: "A1B2C3D4".
String uidToHex() {
  String s = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) s += "0";
    s += String(rfid.uid.uidByte[i], HEX);
  }
  s.toUpperCase();
  return s;
}

void loop() {
  // Y a-t-il un nouveau badge ?
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) {
    delay(100);
    return;
  }

  String uid = uidToHex();
  Serial.print("Badge detecte ! UID : ");
  Serial.println(uid);

  rfid.PICC_HaltA();      // arrête la communication avec ce badge
  delay(1500);            // anti-rebond : évite les lectures multiples
}
