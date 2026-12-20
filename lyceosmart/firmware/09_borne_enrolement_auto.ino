/*
 * LycéoSmart — ÉTAPE 6 : Borne avec ENRÔLEMENT AUTOMATIQUE
 * -------------------------------------------------------
 * En plus du pointage (badge + empreinte + LEDs/buzzer), cette borne sait
 * ENRÔLER une empreinte à distance, déclenchée depuis l'interface admin :
 *
 *   1) L'admin clique "Enrôler" sur la page Enrôlement (choisit l'élève + n°).
 *   2) La borne interroge régulièrement le serveur (toutes les ~2 s).
 *   3) Dès qu'une tâche existe, la borne demande le doigt, l'enregistre dans
 *      le capteur sous le numéro fourni, puis rapporte "OK" au serveur.
 *   4) Le serveur enregistre tout seul l'empreinte en base.
 *
 * Matériel : ESP32 + RC522 + FPM10A + 2 LEDs (verte/rouge) + buzzer
 * Biblios  : MFRC522, Adafruit Fingerprint Sensor Library
 *
 * VOYANTS & BUZZER (signification) :
 *   ✨ démarrage      : rouge puis verte + 1 bip = test du câblage
 *   🟢 vert + 1 bip   : pointage accepté
 *   🟢 vert + 2 bips  : badge OU empreinte enrôlé(e) avec succès
 *   🔴 rouge + 3 bips : refus / erreur (badge inconnu, empreinte non reconnue…)
 *   👆 vert fixe + bip: pose ton doigt (pendant l'enrôlement)
 *
 * Branchement des voyants/buzzer :
 *   LED verte : GPIO25 → résistance 220Ω → LED → GND
 *   LED rouge : GPIO26 → résistance 220Ω → LED → GND
 *   Buzzer (actif) : GPIO27 → buzzer(+) ; buzzer(−) → GND
 *
 * ⚠️ Moniteur série : 115200 bauds.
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

#define LED_VERTE 25
#define LED_ROUGE 26
#define BUZZER    27
#define SS_PIN  5
#define RST_PIN 22

MFRC522 rfid(SS_PIN, RST_PIN);
HardwareSerial fpSerial(2);
Adafruit_Fingerprint finger = Adafruit_Fingerprint(&fpSerial);

unsigned long dernierPoll = 0;
const unsigned long INTERVALLE_POLL = 2000;  // vérifie une tâche toutes les 2 s

// ---------- Feedback (voyants + buzzer) ----------
// Buzzer ACTIF (bipe seul). Si ton buzzer est PASSIF, remplace digitalWrite
// par tone()/noTone() (demande-moi, je t'adapte le code).
void bip(int duree){ digitalWrite(BUZZER,HIGH); delay(duree); digitalWrite(BUZZER,LOW); }

// 🟢 Succès pointage : LED verte + 1 bip court
void vert(){
  digitalWrite(LED_VERTE,HIGH);
  bip(150);
  delay(900);
  digitalWrite(LED_VERTE,LOW);
}

// 🔴 Erreur/refus : LED rouge + 3 bips rapides
void rouge(){
  digitalWrite(LED_ROUGE,HIGH);
  for(int i=0;i<3;i++){ bip(90); delay(90); }
  delay(600);
  digitalWrite(LED_ROUGE,LOW);
}

// 🎫 Enrôlement réussi (badge ou empreinte) : LED verte + 2 bips
void vertEnrolement(){
  digitalWrite(LED_VERTE,HIGH);
  bip(120); delay(120); bip(120);
  delay(800);
  digitalWrite(LED_VERTE,LOW);
}

// 👆 Invitation à poser le doigt : court bip + LED verte fixe (gérée à part)
void bipAttente(){ bip(60); }

// ✨ Test au démarrage : les 2 LEDs s'allument + 1 bip (vérifie le câblage)
void testFeedback(){
  digitalWrite(LED_ROUGE,HIGH); delay(250);
  digitalWrite(LED_ROUGE,LOW);  digitalWrite(LED_VERTE,HIGH); delay(250);
  bip(120);
  digitalWrite(LED_VERTE,LOW);
}

void connectWifi(){
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("WiFi");
  while(WiFi.status()!=WL_CONNECTED){ delay(400); Serial.print("."); }
  Serial.println(" OK " + WiFi.localIP().toString());
}

String uidToHex(){
  String s="";
  for(byte i=0;i<rfid.uid.size;i++){ if(rfid.uid.uidByte[i]<0x10)s+="0"; s+=String(rfid.uid.uidByte[i],HEX); }
  s.toUpperCase(); return s;
}

// ---------- HTTP helpers ----------
String httpGet(const String& path){
  HTTPClient http;
  http.begin(String("http://")+SERVER_IP+":"+SERVER_PORT+path);
  http.addHeader("X-Device-Key", DEVICE_KEY);
  int code = http.GET();
  String body = (code>0)? http.getString() : "";
  http.end();
  return body;
}
int httpPost(const String& path, const String& json){
  HTTPClient http;
  http.begin(String("http://")+SERVER_IP+":"+SERVER_PORT+path);
  http.addHeader("Content-Type","application/json");
  http.addHeader("X-Device-Key", DEVICE_KEY);
  int code = http.POST(json);
  Serial.println("  POST "+path+" -> "+String(code));
  http.end();
  return code;
}

// ---------- POINTAGE ----------
int verifierEmpreinte(){
  Serial.println("Pose ton doigt (pointage)...");
  unsigned long t0=millis();
  while(millis()-t0 < DELAI_EMPREINTE){
    if(finger.getImage()==FINGERPRINT_OK){
      if(finger.image2Tz()!=FINGERPRINT_OK) return -1;
      if(finger.fingerSearch()==FINGERPRINT_OK) return finger.fingerID;
      return -1;
    }
    delay(50);
  }
  return -1;
}

void pointer(const String& uid){
  int id = verifierEmpreinte();
  bool bio = (id>0);
  if(!bio && EXIGER_EMPREINTE){ Serial.println("Refuse: empreinte requise"); rouge(); return; }
  String body = String("{\"badgeUid\":\"")+uid+"\",\"pointAccesId\":\""+POINT_ACCES_ID+
                "\",\"type\":\"ARRIVEE\",\"biometrie\":"+(bio?"true":"false")+
                (id>0?(",\"empreinteId\":"+String(id)):"")+"}";
  int code = httpPost("/api/pointage", body);
  if(code==201) vert(); else rouge();
}

// ---------- ENRÔLEMENT (déclenché par l'admin) ----------
// Enregistre un doigt dans le capteur sous le numéro 'slot'.
uint8_t enrolerDoigt(int slot){
  int p;
  Serial.println(">> ENROLEMENT n#"+String(slot)+" : pose le doigt...");
  bipAttente();                   // bip d'invitation
  digitalWrite(LED_VERTE,HIGH);   // LED verte fixe = pose le doigt
  p=-1; unsigned long t0=millis();
  while(p!=FINGERPRINT_OK){
    if(millis()-t0>20000){ digitalWrite(LED_VERTE,LOW); return 99; } // timeout
    p=finger.getImage();
    delay(50);
  }
  if(finger.image2Tz(1)!=FINGERPRINT_OK){ digitalWrite(LED_VERTE,LOW); return 1; }

  Serial.println(">> Retire le doigt...");
  digitalWrite(LED_VERTE,LOW);
  delay(1500);
  while(finger.getImage()!=FINGERPRINT_NOFINGER) delay(50);

  Serial.println(">> Repose le MEME doigt...");
  bipAttente();                   // bip d'invitation (2e pose)
  digitalWrite(LED_VERTE,HIGH);
  p=-1; t0=millis();
  while(p!=FINGERPRINT_OK){
    if(millis()-t0>20000){ digitalWrite(LED_VERTE,LOW); return 99; }
    p=finger.getImage();
    delay(50);
  }
  digitalWrite(LED_VERTE,LOW);
  if(finger.image2Tz(2)!=FINGERPRINT_OK) return 1;
  if(finger.createModel()!=FINGERPRINT_OK) return 2;  // les 2 ne correspondent pas
  return finger.storeModel(slot);                     // 0 = OK
}

bool modeCaptureBadge = false;   // mis à jour par le serveur

// Interroge le serveur : tâche d'empreinte à faire ? mode capture badge actif ?
void traiterTacheEnrolement(){
  String r = httpGet("/api/enrolement/tache");

  // Le serveur indique s'il faut capturer le prochain badge (enrôlement RFID).
  modeCaptureBadge = (r.indexOf("\"captureBadge\":true") >= 0);

  // Y a-t-il une tâche d'empreinte ? {"tache":{"id":"...","slot":N,...}}
  if(r.indexOf("\"slot\"")<0) return;

  int iId = r.indexOf("\"id\":\"");
  String id = "";
  if(iId>=0){ int s=iId+6; int e=r.indexOf("\"", s); id=r.substring(s,e); }
  int iSlot = r.indexOf("\"slot\":");
  int slot = 0;
  if(iSlot>=0){ slot = r.substring(iSlot+7).toInt(); }
  if(id=="" || slot<=0) return;

  Serial.println("\n=== Tache d'enrolement empreinte (id="+id+", slot="+String(slot)+") ===");
  uint8_t res = enrolerDoigt(slot);
  bool ok = (res==0);
  Serial.println(ok ? "Enrolement capteur OK" : ("Echec capteur code="+String(res)));
  httpPost("/api/enrolement/resultat",
           String("{\"id\":\"")+id+"\",\"ok\":"+(ok?"true":"false")+"}");
  if(ok) vertEnrolement(); else rouge();   // 2 bips = empreinte enrôlée
}

void setup(){
  Serial.begin(115200); delay(500);
  pinMode(LED_VERTE,OUTPUT); pinMode(LED_ROUGE,OUTPUT); pinMode(BUZZER,OUTPUT);
  digitalWrite(LED_VERTE,LOW); digitalWrite(LED_ROUGE,LOW); digitalWrite(BUZZER,LOW);
  testFeedback();                 // ✨ vérifie LEDs + buzzer dès l'allumage
  SPI.begin(); rfid.PCD_Init();
  fpSerial.begin(57600, SERIAL_8N1, 16, 17); delay(100);
  if(finger.verifyPassword()) Serial.println("Capteur empreinte OK.");
  else Serial.println("⚠️ Capteur empreinte introuvable (TX/RX ?).");
  connectWifi();
  digitalWrite(LED_VERTE,HIGH); delay(150); digitalWrite(LED_VERTE,LOW); // WiFi OK = clin d'oeil vert
  Serial.println("=== Borne prete (pointage + enrolement auto) ===");
}

void loop(){
  if(WiFi.status()!=WL_CONNECTED) connectWifi();

  // 1) Y a-t-il une tâche d'enrôlement à exécuter ? (toutes les 2 s)
  if(millis()-dernierPoll > INTERVALLE_POLL){
    dernierPoll = millis();
    traiterTacheEnrolement();
  }

  // 2) Un badge est-il présenté ?
  if(rfid.PICC_IsNewCardPresent() && rfid.PICC_ReadCardSerial()){
    String uid = uidToHex();
    if(modeCaptureBadge){
      // Mode enrôlement RFID : on envoie l'UID au serveur (pas de pointage).
      Serial.println("\n[Enrolement badge] "+uid);
      int code = httpPost("/api/pointage/scan", String("{\"badgeUid\":\"")+uid+"\"}");
      if(code==201){ vertEnrolement(); modeCaptureBadge=false; } else rouge();  // 2 bips = badge capturé
    } else {
      // Pointage normal.
      Serial.println("\nBadge : "+uid);
      pointer(uid);
    }
    rfid.PICC_HaltA();
    delay(2000);
  }
  delay(80);
}
