# Firmware ESP32 - Smart Waste Management

## Materiel
ESP32-WROOM-32, 1 LED + resistance 220 ohms, HC-SR04 (optionnel) avec pont diviseur 1 kohm / 2 kohm sur ECHO.

## Branchements
| Element | Broche ESP32 |
|---|---|
| LED (via 220 ohms) | GPIO 25 |
| HC-SR04 TRIG | GPIO 18 |
| HC-SR04 ECHO (via pont diviseur) | GPIO 19 |
| HC-SR04 VCC | VIN (5 V) |
| GND communs | GND |

## Bibliotheques Arduino
PubSubClient (Nick O'Leary), ArduinoJson v7 (Benoit Blanchon).

## Mise en route
1. Copier `config/config.example.h` vers `src/main/config.h` et le remplir.
2. Ouvrir `src/main/main.ino`, carte "ESP32 Dev Module", televerser.
3. Mode simulation : constante `SIMULATION` (true par defaut). Les donnees simulees portent `source: "simulated"`.

## Topics MQTT (prefixe kit-esp32/13/<A|B>/<equipe>/)
| Topic | Sens | Contenu |
|---|---|---|
| telemetry | ESP32 -> backend | deviceId, timestamp, source, bins[] (binId, zoneId, level, source) |
| cmd | backend -> ESP32 | {"action":"vider","binId":2} ou {"action":"led","etat":2} |
| config | backend -> ESP32 | {"orange":50,"rouge":80} |
| status | ESP32 -> backend | online / offline (Last Will, retained) |

etat LED : -1 automatique, 0 eteinte, 1 clignotement lent, 2 clignotement rapide.
