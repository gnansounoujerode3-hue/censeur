/*
 * LycéoSmart — Test ultra-simple du moniteur série
 * ------------------------------------------------
 * Ce code n'utilise AUCUN capteur. Il écrit juste un message en boucle.
 * But : vérifier que le téléversement et le moniteur série fonctionnent.
 *
 * Carte : ESP32 Dev Module
 *
 * ⚠️ Règle le moniteur série sur 57600 bauds.
 * Si tu vois "Bonjour" défiler -> moniteur OK, le souci vient du capteur/câblage.
 * Si tu ne vois RIEN -> le souci est le port/téléversement/vitesse du moniteur.
 */

int compteur = 0;

void setup() {
  Serial.begin(57600);
  delay(1000);
  Serial.println("\n=== TEST MONITEUR OK ===");
}

void loop() {
  compteur++;
  Serial.print("Bonjour ! Message numero ");
  Serial.println(compteur);
  delay(1000);   // un message par seconde
}
