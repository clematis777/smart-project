
// Smart Waste Management - firmware ESP32 (sujet 13)
// Broker : Mosquitto (MQTT sans TLS, authentifie)
// Bibliotheques : PubSubClient, ArduinoJson (v7)
// Moniteur serie : 115200 bauds
 
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include "config.h"
 
// ---------- Configuration ----------
const bool  SIMULATION = false;   // false : la poubelle 1 est lue sur le HC-SR04
const float HAUTEUR_CM = 16.0;   // distance capteur - fond, poubelle vide
const int   TRIG = 18, ECHO = 19, LED = 25;
const unsigned long PERIODE_MS = 5000;
 
const int NB = 6;                          // 6 poubelles, 3 zones
const int ZONE[NB] = {1, 1, 2, 2, 3, 3};   // la poubelle 1 est la poubelle physique
int  niveau[NB] = {10, 15, 20, 25, 5, 30};
bool reel[NB];
 
int seuilOrange = 50, seuilRouge = 80;     // modifiables via le topic config
int ledForce = -1;                         // -1 auto, 0 eteinte, 1 lente, 2 rapide
 
// ---------- Etat interne ----------
WiFiClient reseau;
PubSubClient client(reseau);
String topicTelemetry, topicCmd, topicStatus, topicConfig;
unsigned long dernierCycle = 0, dernierClignote = 0, dernierEssai = 0;
bool ledAllumee = false, publierMaintenant = false;
int dernierEtatLed = -2;
bool wifiAnnonce = false;
 
int etatDuNiveau(int n) {
  return n >= seuilRouge ? 2 : (n >= seuilOrange ? 1 : 0);
}
 
const char* nomEtat(int e) {
  return e == 0 ? "eteinte" : (e == 1 ? "clignotement lent" : "clignotement rapide");
}
 
int lireNiveauReel() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long duree = pulseIn(ECHO, HIGH, 30000);
  if (duree == 0) return -1;               // pas d'echo
  float distance = duree * 0.0343 / 2;
  return constrain((int)((HAUTEUR_CM - distance) * 100 / HAUTEUR_CM), 0, 100);
}
 
void mettreAJourNiveaux() {
  for (int i = 0; i < NB; i++) {
    if (reel[i]) {
      int n = lireNiveauReel();
      if (n >= 0) niveau[i] = n;
      else Serial.println("[capteur] pas d'echo (HC-SR04)");
    } else if (random(0, 4) == 0) {                         // +1 % environ toutes les 20 s
      niveau[i] = min(100, niveau[i] + 1);
    }
  }
}
 
void afficherNiveaux() {
  Serial.print("[niveaux]");
  for (int i = 0; i < NB; i++) {
    Serial.printf(" P%d(z%d)=%d%%%s", i + 1, ZONE[i], niveau[i], reel[i] ? "*" : "");
  }
  Serial.println("   (* = reel)");
}
 
void publierTelemetry() {
  if (!client.connected()) {
    Serial.println("[telemetry] non publiee : MQTT deconnecte");
    return;
  }
  if (time(nullptr) < 1700000000) {
    Serial.println("[telemetry] non publiee : heure NTP pas encore recue");
    return;
  }
  JsonDocument doc;
  bool uneSimulee = false;
  doc["deviceId"]  = DEVICE_ID;
  doc["timestamp"] = (long)time(nullptr);
  JsonArray bins = doc["bins"].to<JsonArray>();
  for (int i = 0; i < NB; i++) {
    JsonObject b = bins.add<JsonObject>();
    b["binId"]  = i + 1;
    b["zoneId"] = ZONE[i];
    b["level"]  = niveau[i];
    b["source"] = reel[i] ? "real" : "simulated";
    if (!reel[i]) uneSimulee = true;
  }
  doc["source"] = uneSimulee ? "simulated" : "real";
  char buf[768];
  size_t n = serializeJson(doc, buf, sizeof buf);
  bool ok = client.publish(topicTelemetry.c_str(), buf);
  Serial.printf("[telemetry] %s (%u octets)\n", ok ? "publiee" : "ECHEC", (unsigned)n);
}
 
void onMessage(char* topic, byte* payload, unsigned int len) {
  String msg;
  for (unsigned int i = 0; i < len; i++) msg += (char)payload[i];
  Serial.printf("[recu] %s : %s\n", topic, msg.c_str());
 
  JsonDocument doc;
  if (deserializeJson(doc, payload, len)) {
    Serial.println("[recu] JSON invalide, ignore");
    return;
  }
  String t = topic;
 
  if (t == topicCmd) {
    const char* action = doc["action"] | "";
    if (!strcmp(action, "vider")) {
      int id = doc["binId"] | 0;
      if (id < 1 || id > NB) {
        Serial.println("[cmd] vider : binId invalide");
      } else if (reel[id - 1]) {
        Serial.println("[cmd] vider : poubelle reelle, a vider physiquement");
      } else {
        niveau[id - 1] = 0;
        publierMaintenant = true;
        Serial.printf("[cmd] poubelle %d videe\n", id);
      }
    } else if (!strcmp(action, "led")) {
      int e = doc["etat"] | -1;
      ledForce = (e >= -1 && e <= 2) ? e : -1;
      Serial.printf("[cmd] LED : %s\n", ledForce == -1 ? "mode automatique" : nomEtat(ledForce));
    } else {
      Serial.println("[cmd] action inconnue");
    }
  } else if (t == topicConfig) {
    int o = doc["orange"] | seuilOrange;
    int r = doc["rouge"]  | seuilRouge;
    if (o > 0 && r > o && r <= 100) {
      seuilOrange = o; seuilRouge = r;
      Serial.printf("[config] seuils : orange=%d%% rouge=%d%%\n", o, r);
    } else {
      Serial.println("[config] seuils invalides, ignores");
    }
  }
}
 
void mettreAJourLed() {
  int etat = ledForce;
  if (etat == -1) {                                        // auto : pire etat
    etat = 0;
    for (int i = 0; i < NB; i++) etat = max(etat, etatDuNiveau(niveau[i]));
  }
  if (etat != dernierEtatLed) {
    dernierEtatLed = etat;
    Serial.printf("[led] %s%s\n", nomEtat(etat), ledForce == -1 ? " (auto)" : " (force)");
  }
  if (etat == 0) { digitalWrite(LED, LOW); ledAllumee = false; return; }
  unsigned long demi = (etat == 1) ? 500 : 100;            // lent ou rapide
  if (millis() - dernierClignote >= demi) {
    dernierClignote = millis();
    ledAllumee = !ledAllumee;
    digitalWrite(LED, ledAllumee);
  }
}
 
void maintenirConnexions() {                               // non bloquant
  if (WiFi.status() != WL_CONNECTED) {
    wifiAnnonce = false;
    if (millis() - dernierEssai > 5000) {
      dernierEssai = millis();
      Serial.printf("[wifi] connexion a [%s]...\n", WIFI_SSID);
      WiFi.disconnect();
      WiFi.begin(WIFI_SSID, WIFI_PASS);
    }
    return;
  }
  if (!wifiAnnonce) {
    wifiAnnonce = true;
    Serial.printf("[wifi] connecte, IP %s\n", WiFi.localIP().toString().c_str());
  }
  if (!client.connected() && millis() - dernierEssai > 5000) {
    dernierEssai = millis();
    Serial.printf("[mqtt] connexion a %s:%d...\n", MQTT_HOST, MQTT_PORT);
    if (client.connect(DEVICE_ID, MQTT_USER, MQTT_PASS,
                       topicStatus.c_str(), 1, true, "offline")) {   // Last Will
      client.subscribe(topicCmd.c_str(), 1);
      client.subscribe(topicConfig.c_str(), 1);
      client.publish(topicStatus.c_str(), "online", true);
      Serial.println("[mqtt] connecte, status online");
    } else {
      Serial.printf("[mqtt] echec, code %d (-2 broker injoignable, 4/5 identifiants)\n", client.state());
    }
  }
}
 
void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n=== Smart Waste Management - ESP32 ===");
  Serial.printf("Mode : %s\n", SIMULATION ? "simulation" : "capteur reel (poubelle 1)");
 
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(LED, OUTPUT);
  for (int i = 0; i < NB; i++) reel[i] = (i == 0 && !SIMULATION);
 
  String base = String("kit-esp32/13/") + EQUIPE + "/";
  topicTelemetry = base + "telemetry";
  topicCmd       = base + "cmd";
  topicStatus    = base + "status";
  topicConfig    = base + "config";
  Serial.printf("Topics : %s*\n", base.c_str());
 
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  configTime(0, 0, "pool.ntp.org");
  client.setServer(MQTT_HOST, MQTT_PORT);
  client.setCallback(onMessage);
  client.setBufferSize(1024);
}
 
void loop() {
  maintenirConnexions();
  client.loop();
 
  if (millis() - dernierCycle >= PERIODE_MS) {
    dernierCycle = millis();
    mettreAJourNiveaux();
    afficherNiveaux();
    publierTelemetry();
  }
  if (publierMaintenant) { publierMaintenant = false; publierTelemetry(); }
  mettreAJourLed();
}