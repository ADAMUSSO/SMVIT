// Test zapojenia: ESP32-C6 / ESP32-S3 + OLED 0.91" SSD1306 (I2C) + DHT11.
//   OLED:  SDA = GPIO6, SCL = GPIO7
//   DHT11: DATA = GPIO2
// Tieto piny majú C6 aj S3 a neovplyvňujú štart čipu.
//
// Po štarte:
//   1. prehľadá I2C zbernicu a vypíše nájdené adresy (OLED 0x3C),
//   2. každé 2 s zmeria teplotu a vlhkosť, vypíše ich do sériovej linky
//      a zobrazí na displeji.

#include <Arduino.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <DHTesp.h>

#define PIN_SDA 6
#define PIN_SCL 7
#define PIN_DHT 2

// Malý obdĺžnikový displej (0.91") má 128x32. Ak máš 0.96" (128x64), zmeň na 64.
#define OLED_SIRKA 128
#define OLED_VYSKA 32

Adafruit_SSD1306 displej(OLED_SIRKA, OLED_VYSKA, &Wire, -1);
DHTesp dht;

bool displejOk = false;

bool odpoveda(uint8_t adresa) {
  Wire.beginTransmission(adresa);
  return Wire.endTransmission() == 0;
}

void skenujI2C() {
  Serial.println("Skenujem I2C zbernicu...");
  int pocet = 0;
  for (uint8_t adresa = 1; adresa < 127; adresa++) {
    if (odpoveda(adresa)) {
      Serial.printf("  najdene zariadenie na 0x%02X", adresa);
      if (adresa == 0x3C || adresa == 0x3D) Serial.print("  (OLED displej)");
      Serial.println();
      pocet++;
    }
  }
  if (pocet == 0) {
    Serial.println("  nic nenajdene -> skontroluj SDA/SCL, VCC a GND displeja");
  }
}

void zobrazText(const char *riadok1, const char *riadok2) {
  if (!displejOk) return;
  displej.clearDisplay();
  displej.setTextSize(1);
  displej.setCursor(0, 0);
  displej.println(riadok1);
  displej.println(riadok2);
  displej.display();
}

void setup() {
  Serial.begin(115200);
  // C6/S3 majú USB priamo v čipe: počkaj max 3 s, kým sa otvorí sériový monitor.
  while (!Serial && millis() < 3000) delay(10);
  Serial.println();
  Serial.println("=== humidity_checker test ===");

  Wire.begin(PIN_SDA, PIN_SCL);
  skenujI2C();

  // begin() nekontroluje, či displej naozaj odpovedá, preto najprv odpoveda().
  // Displej býva na 0x3C, niektoré kusy na 0x3D.
  uint8_t adresaOled = odpoveda(0x3C) ? 0x3C : 0x3D;
  displejOk = odpoveda(adresaOled) && displej.begin(SSD1306_SWITCHCAPVCC, adresaOled);
  if (displejOk) {
    Serial.println("OLED: OK");
    displej.setTextColor(SSD1306_WHITE);
    zobrazText("humidity_checker", "startujem...");
  } else {
    Serial.println("OLED: NENAJDENY");
  }

  dht.setup(PIN_DHT, DHTesp::DHT11);

  delay(2000);  // DHT11 potrebuje po zapnutí chvíľu
}

void loop() {
  TempAndHumidity d = dht.getTempAndHumidity();

  if (dht.getStatus() != DHTesp::ERROR_NONE) {
    Serial.printf("DHT11 chyba: %s -> skontroluj DATA na GPIO%d a rezistor\n",
                  dht.getStatusString(), PIN_DHT);
    zobrazText("Chyba DHT11:", dht.getStatusString());
    delay(2000);
    return;
  }

  Serial.printf("Teplota: %.1f C   Vlhkost: %.0f %%\n", d.temperature, d.humidity);

  if (displejOk) {
    displej.clearDisplay();
    displej.setTextSize(2);  // 16 px na riadok -> 2 riadky na 128x32
    displej.setCursor(0, 0);
    displej.printf("%.1f C", d.temperature);
    displej.setCursor(0, 16);
    displej.printf("%.0f %%", d.humidity);
    displej.display();
  }

  delay(2000);  // DHT11 sa nesmie čítať častejšie ako raz za 1 s
}
