/*
 * LycéoSmart — ESP32-CAM : surveillance des passages (fuyards)
 * -----------------------------------------------------------
 * Au-dessus d'une porte. Pendant les heures de cours, détecte un mouvement
 * (comparaison d'images) et envoie une rafale de photos au serveur, qui en
 * fait un GIF animé.
 *
 * Carte : AI Thinker ESP32-CAM
 * Aucune bibliothèque externe (caméra gérée par le core ESP32).
 *
 * ⚠️ Pour téléverser : GPIO0 -> GND + RESET. Puis débrancher GPIO0 + RESET.
 */

#include "esp_camera.h"
#include <WiFi.h>
#include <HTTPClient.h>
#include "base64.h"   // fourni par le core ESP32 (mbedtls)

// ====== À MODIFIER ======
const char* WIFI_SSID     = "Celtiis Mifi 4G-250C";
const char* WIFI_PASSWORD = "80097566";
const char* SERVER_IP     = "192.168.1.198";    // IP de ton PC / serveur
const int   SERVER_PORT   = 4000;
const char* DEVICE_KEY    = "borne-dev-key";   // = DEVICE_API_KEY du serveur
const char* CAMERA_ID     = "CAM-PORTE-1";
const char* LIBELLE       = "Porte 2nde A";
// =========================

// Réglages détection / rafale
const int   NB_PHOTOS      = 10;     // images par rafale
const int   DELAI_PHOTO_MS = 250;   // intervalle entre photos
const int   SEUIL_MOUVEMENT = 12;   // sensibilité (plus petit = plus sensible)
const unsigned long INTERVALLE_CHECK = 5000; // vérifie mouvement toutes les 2 s

// --- Brochage caméra AI-Thinker ---
#define PWDN_GPIO_NUM 32
#define RESET_GPIO_NUM -1
#define XCLK_GPIO_NUM 0
#define SIOD_GPIO_NUM 26
#define SIOC_GPIO_NUM 27
#define Y9_GPIO_NUM 35
#define Y8_GPIO_NUM 34
#define Y7_GPIO_NUM 39
#define Y6_GPIO_NUM 36
#define Y5_GPIO_NUM 21
#define Y4_GPIO_NUM 19
#define Y3_GPIO_NUM 18
#define Y2_GPIO_NUM 5
#define VSYNC_GPIO_NUM 25
#define HREF_GPIO_NUM 23
#define PCLK_GPIO_NUM 22

unsigned long dernierCheck = 0;
bool surveiller = false;
unsigned long dernierEtat = 0;

// Empreinte d'image précédente (pour détecter le mouvement).
uint32_t signaturePrecedente = 0;

void initCamera() {
  camera_config_t config;
  config.ledc_channel = LEDC_CHANNEL_0;
  config.ledc_timer = LEDC_TIMER_0;
  config.pin_d0 = Y2_GPIO_NUM; config.pin_d1 = Y3_GPIO_NUM;
  config.pin_d2 = Y4_GPIO_NUM; config.pin_d3 = Y5_GPIO_NUM;
  config.pin_d4 = Y6_GPIO_NUM; config.pin_d5 = Y7_GPIO_NUM;
  config.pin_d6 = Y8_GPIO_NUM; config.pin_d7 = Y9_GPIO_NUM;
  config.pin_xclk = XCLK_GPIO_NUM; config.pin_pclk = PCLK_GPIO_NUM;
  config.pin_vsync = VSYNC_GPIO_NUM; config.pin_href = HREF_GPIO_NUM;
  config.pin_sccb_sda = SIOD_GPIO_NUM; config.pin_sccb_scl = SIOC_GPIO_NUM;
  config.pin_pwdn = PWDN_GPIO_NUM; config.pin_reset = RESET_GPIO_NUM;
  config.xclk_freq_hz = 20000000;
  config.pixel_format = PIXFORMAT_JPEG;
  config.frame_size = FRAMESIZE_QVGA;   // 320x240 : léger, suffisant
  config.jpeg_quality = 12;
  config.fb_count = 1;

  if (esp_camera_init(&config) != ESP_OK) {
    Serial.println("❌ Camera init failed (verifie l'alim 5V).");
    delay(2000); ESP.restart();
  }
  Serial.println("✅ Camera OK");
}

void connectWifi() {
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("WiFi");
  while (WiFi.status() != WL_CONNECTED) { delay(400); Serial.print("."); }
  Serial.println(" OK " + WiFi.localIP().toString());
}

// Calcule une "signature" simple de l'image (somme échantillonnée) pour
// détecter un changement notable entre deux prises.
uint32_t signature(camera_fb_t* fb) {
  uint32_t s = 0;
  for (size_t i = 0; i < fb->len; i += 64) s += fb->buf[i];
  return s;
}

// Demande au serveur si on doit surveiller (heures de cours).
void majEtatSurveillance() {
  if (WiFi.status() != WL_CONNECTED) connectWifi();
  HTTPClient http;
  http.begin(String("http://") + SERVER_IP + ":" + SERVER_PORT + "/api/surveillance/etat");
  http.addHeader("X-Device-Key", DEVICE_KEY);
  if (http.GET() == 200) {
    surveiller = http.getString().indexOf("true") >= 0;
  }
  http.end();
}

// Prend une rafale et l'envoie au serveur (JSON avec images base64).
void envoyerRafale() {
  String body = String("{\"cameraId\":\"") + CAMERA_ID +
                "\",\"libelle\":\"" + LIBELLE +
                "\",\"delayMs\":" + DELAI_PHOTO_MS + ",\"images\":[";
  for (int i = 0; i < NB_PHOTOS; i++) {
    camera_fb_t* fb = esp_camera_fb_get();
    if (!fb) continue;
    String b64 = base64::encode(fb->buf, fb->len);
    body += "\"" + b64 + "\"";
    if (i < NB_PHOTOS - 1) body += ",";
    esp_camera_fb_return(fb);
    delay(DELAI_PHOTO_MS);
  }
  body += "]}";

  HTTPClient http;
  http.begin(String("http://") + SERVER_IP + ":" + SERVER_PORT + "/api/surveillance/capture");
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Key", DEVICE_KEY);
  int code = http.POST(body);
  Serial.println("Rafale envoyee -> " + String(code));
  http.end();
}

void setup() {
  Serial.begin(115200);
  delay(300);
  initCamera();
  connectWifi();
  majEtatSurveillance();
  Serial.println("=== ESP32-CAM prete ===");
}

void loop() {
  unsigned long now = millis();

  // Met à jour l'état de surveillance toutes les 10 s.
  if (now - dernierEtat > 10000) {
    dernierEtat = now;
    majEtatSurveillance();
    Serial.println(surveiller ? "[Cours] surveillance ACTIVE" : "[Hors cours] inactif");
  }

  if (!surveiller) { delay(500); return; }

  // Vérifie le mouvement à intervalle régulier.
  if (now - dernierCheck > INTERVALLE_CHECK) {
    dernierCheck = now;
    camera_fb_t* fb = esp_camera_fb_get();
    if (!fb) return;
    uint32_t sig = signature(fb);
    esp_camera_fb_return(fb);

    long diff = labs((long)sig - (long)signaturePrecedente);
    if (signaturePrecedente != 0 && diff > SEUIL_MOUVEMENT * 100) {
      Serial.println("Mouvement detecte -> capture !");
      envoyerRafale();
    }
    signaturePrecedente = sig;
  }
  delay(100);
}
