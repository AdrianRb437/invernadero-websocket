INVERNADERO FLASK + WEBSOCKET + ESP32

1) Instala dependencias:
   pip install -r requirements.txt

2) Ejecuta servidor:
   python app.py

3) Abre en el navegador:
   http://localhost:5000

4) En el código ESP32 cambia:
   WIFI_SSID
   WIFI_PASSWORD
   SERVER_HOST

SERVER_HOST debe ser la IP de tu computadora dentro de la misma red WiFi.
En Windows puedes verla con:
   ipconfig

Busca la IPv4 de tu adaptador WiFi, por ejemplo 192.168.1.70.

Librerías Arduino necesarias:
- DHT sensor library by Adafruit
- Adafruit Unified Sensor
- ESP32Servo
- WebSockets by Markus Sattler
- ArduinoJson by Benoit Blanchon

Conexión:
- ESP32 y computadora deben estar en la misma red WiFi.
- Si usas fuente externa para servos o MQ-5, une GND de fuente externa con GND del ESP32.
