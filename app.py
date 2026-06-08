from flask import Flask, render_template
from flask_sock import Sock
import json
import threading
from datetime import datetime

app = Flask(__name__)
sock = Sock(app)

# Clientes conectados desde navegador
web_clients = set()

# Cliente ESP32 conectado
esp32_client = None

# Bloqueo para evitar errores al acceder a clientes al mismo tiempo
clients_lock = threading.Lock()

# Últimos datos recibidos del ESP32
last_sensor_data = {
    "type": "sensor_data",
    "connected": False,
    "temp1": None,
    "hum1": None,
    "temp2": None,
    "hum2": None,
    "temp3": None,
    "hum3": None,
    "soil1": None,
    "soil2": None,
    "soil3": None,
    "mq5": None,
    "ventanaManual": False,
    "ventanasAbiertas": False,
    "updatedAt": None
}


@app.route("/")
def index():
    return render_template("index.html")


def send_safe(ws, payload):
    """
    Envía JSON de forma segura a un WebSocket.
    Si falla, regresa False.
    """
    try:
        ws.send(json.dumps(payload))
        return True
    except Exception as e:
        print("Error enviando mensaje:", e)
        return False


def broadcast_to_web(payload):
    """
    Reenvía información a todos los navegadores conectados.
    """
    global web_clients

    dead_clients = []

    with clients_lock:
        clients_copy = list(web_clients)

    for client in clients_copy:
        ok = send_safe(client, payload)
        if not ok:
            dead_clients.append(client)

    if dead_clients:
        with clients_lock:
            for client in dead_clients:
                web_clients.discard(client)


@sock.route("/ws/web")
def web_socket(ws):
    """
    WebSocket para la interfaz web 3D.
    Recibe comandos del navegador y los manda al ESP32.
    """
    global esp32_client

    print("Cliente web conectado")

    with clients_lock:
        web_clients.add(ws)
        esp_connected = esp32_client is not None

    # Enviar estado inicial al navegador
    send_safe(ws, {
        "type": "server_status",
        "esp32Connected": esp_connected
    })

    # Enviar últimos datos conocidos
    send_safe(ws, last_sensor_data)

    try:
        while True:
            message = ws.receive()

            if message is None:
                break

            try:
                data = json.loads(message)
            except json.JSONDecodeError:
                send_safe(ws, {
                    "type": "error",
                    "message": "JSON inválido recibido desde navegador"
                })
                continue

            print("Mensaje recibido desde web:", data)

            msg_type = data.get("type")

            if msg_type == "command":
                cmd = data.get("cmd")

                command = {
                    "type": "command",
                    "cmd": cmd
                }

                with clients_lock:
                    esp = esp32_client

                if esp is not None:
                    ok = send_safe(esp, command)

                    send_safe(ws, {
                        "type": "command_status",
                        "sent": ok,
                        "cmd": cmd
                    })

                    if ok:
                        print("Comando enviado al ESP32:", command)
                    else:
                        print("No se pudo enviar comando al ESP32")
                else:
                    send_safe(ws, {
                        "type": "command_status",
                        "sent": False,
                        "cmd": cmd,
                        "error": "ESP32 no conectado"
                    })

    except Exception as e:
        print("Error en WebSocket web:", e)

    finally:
        with clients_lock:
            web_clients.discard(ws)

        print("Cliente web desconectado")


@sock.route("/ws/esp32")
def esp32_socket(ws):
    """
    WebSocket para el ESP32.
    Recibe datos de sensores y los reenvía al navegador.
    """
    global esp32_client
    global last_sensor_data

    print("ESP32 conectado")

    with clients_lock:
        esp32_client = ws

    broadcast_to_web({
        "type": "server_status",
        "esp32Connected": True
    })

    try:
        while True:
            message = ws.receive()

            if message is None:
                break

            try:
                data = json.loads(message)
            except json.JSONDecodeError:
                print("JSON inválido recibido desde ESP32")
                continue

            print("Mensaje recibido desde ESP32:", data)

            if data.get("type") == "sensor_data":
                data["updatedAt"] = datetime.now().strftime("%H:%M:%S")
                data["connected"] = True

                last_sensor_data = data

                broadcast_to_web(data)

            elif data.get("type") in ["status", "esp32_status"]:
                broadcast_to_web(data)

    except Exception as e:
        print("Error en WebSocket ESP32:", e)

        broadcast_to_web({
            "type": "error",
            "message": f"Error ESP32: {e}"
        })

    finally:
        with clients_lock:
            if esp32_client == ws:
                esp32_client = None

        broadcast_to_web({
            "type": "server_status",
            "esp32Connected": False
        })

        print("ESP32 desconectado")


if __name__ == "__main__":
    # host='0.0.0.0' permite acceso desde otros dispositivos de la red.
    app.run(host="0.0.0.0", port=5000, debug=True)