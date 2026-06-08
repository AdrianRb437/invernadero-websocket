import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// =========================
// CANVAS
// =========================
const canvas = document.getElementById("canvas3d");

// =========================
// ESCENA
// =========================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x202020);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

camera.position.set(5, 4, 7);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// =========================
// LUCES
// =========================
scene.add(new THREE.AmbientLight(0xffffff, 0.65));

const luz = new THREE.DirectionalLight(0xffffff, 1);
luz.position.set(5, 8, 5);
scene.add(luz);

// =========================
// MATERIALES
// =========================
const matPVC = new THREE.MeshStandardMaterial({ color: 0xf2f2e8 });
const matUnicel = new THREE.MeshStandardMaterial({ color: 0xffffff });
const matBandeja = new THREE.MeshStandardMaterial({ color: 0xf0f0f0 });
const matTierra = new THREE.MeshStandardMaterial({ color: 0x4a3624 });

const matPlastico = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.25,
  side: THREE.DoubleSide
});

const matVentana = new THREE.MeshStandardMaterial({
  color: 0xdff8ff,
  transparent: true,
  opacity: 0.45,
  side: THREE.DoubleSide
});

const matServo = new THREE.MeshStandardMaterial({ color: 0x14213d });
const matSensorAzul = new THREE.MeshStandardMaterial({ color: 0x008cff });
const matSensorNegro = new THREE.MeshStandardMaterial({ color: 0x111111 });
const matCableRojo = new THREE.MeshStandardMaterial({ color: 0xff2020 });

// =========================
// GRUPOS
// =========================
const invernadero = new THREE.Group();
scene.add(invernadero);

const ventanas = [];
let objetivoVentanas = 0;
let anguloVentanas = 0;

// =========================
// FUNCIONES 3D
// =========================
function crearCaja(w, h, d, material, x, y, z) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, material);

  mesh.position.set(x, y, z);
  invernadero.add(mesh);

  return mesh;
}

function crearTuboEntre(p1, p2, radio = 0.055) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const largo = dir.length();

  const geo = new THREE.CylinderGeometry(radio, radio, largo, 24);
  const tubo = new THREE.Mesh(geo, matPVC);

  const centro = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
  tubo.position.copy(centro);

  const ejeY = new THREE.Vector3(0, 1, 0);
  tubo.quaternion.setFromUnitVectors(ejeY, dir.clone().normalize());

  invernadero.add(tubo);

  return tubo;
}

function crearServo(x, y, z, rotY = 0) {
  const servo = new THREE.Group();

  const cuerpo = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.28, 0.12),
    matServo
  );

  servo.add(cuerpo);

  const eje = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.05, 16),
    new THREE.MeshStandardMaterial({ color: 0xffffff })
  );

  eje.rotation.x = Math.PI / 2;
  eje.position.z = 0.08;

  servo.add(eje);

  servo.position.set(x, y, z);
  servo.rotation.y = rotY;

  invernadero.add(servo);

  return servo;
}

function crearVentana(nombre, x, y, z, lado) {
  const grupo = new THREE.Group();

  const lamina = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.78, 0.04),
    matVentana
  );

  lamina.position.y = -0.39;
  grupo.add(lamina);

  const bisagra = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 1.6, 16),
    matPVC
  );

  bisagra.rotation.z = Math.PI / 2;
  grupo.add(bisagra);

  grupo.position.set(x, y, z);
  grupo.userData.lado = lado;
  grupo.userData.nombre = nombre;

  invernadero.add(grupo);
  ventanas.push(grupo);

  return grupo;
}

function crearDHT(x, y, z) {
  const sensor = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.22, 0.06),
    matSensorAzul
  );

  sensor.position.set(x, y, z);
  invernadero.add(sensor);

  return sensor;
}

function crearSensorSuelo(x, y, z) {
  const grupo = new THREE.Group();

  const placa = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.06, 0.16),
    matSensorNegro
  );

  grupo.add(placa);

  const punta1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.03, 0.55),
    new THREE.MeshStandardMaterial({ color: 0xc0c0c0 })
  );

  punta1.position.x = -0.07;
  punta1.position.z = 0.32;

  grupo.add(punta1);

  const punta2 = punta1.clone();
  punta2.position.x = 0.07;

  grupo.add(punta2);

  grupo.position.set(x, y, z);
  grupo.rotation.x = -0.15;
  grupo.rotation.z = 0.1;

  invernadero.add(grupo);

  return grupo;
}

function crearCableRojo() {
  const curva = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.5, 0.65, -0.8),
    new THREE.Vector3(-0.7, 0.9, -0.4),
    new THREE.Vector3(0.2, 0.75, -0.3),
    new THREE.Vector3(1.3, 0.6, -0.8)
  ]);

  const geo = new THREE.TubeGeometry(curva, 40, 0.025, 8, false);
  const cable = new THREE.Mesh(geo, matCableRojo);

  invernadero.add(cable);

  return cable;
}

function crearPuertaHuecaFrontal(x1) {
  const puerta = new THREE.Group();

  const anchoPuerta = 0.75;
  const altoPuerta = 1.25;
  const grosor = 0.045;

  const marcoInferior = new THREE.Mesh(
    new THREE.BoxGeometry(anchoPuerta, grosor, grosor),
    matPVC
  );

  marcoInferior.position.set(0, 0, 0);
  puerta.add(marcoInferior);

  const marcoSuperior = new THREE.Mesh(
    new THREE.BoxGeometry(anchoPuerta, grosor, grosor),
    matPVC
  );

  marcoSuperior.position.set(0, altoPuerta, 0);
  puerta.add(marcoSuperior);

  const marcoIzquierdo = new THREE.Mesh(
    new THREE.BoxGeometry(grosor, altoPuerta, grosor),
    matPVC
  );

  marcoIzquierdo.position.set(-anchoPuerta / 2, altoPuerta / 2, 0);
  puerta.add(marcoIzquierdo);

  const marcoDerecho = new THREE.Mesh(
    new THREE.BoxGeometry(grosor, altoPuerta, grosor),
    matPVC
  );

  marcoDerecho.position.set(anchoPuerta / 2, altoPuerta / 2, 0);
  puerta.add(marcoDerecho);

  puerta.position.set(x1 - 0.12, 0.38, 0);
  puerta.rotation.y = Math.PI / 2;

  invernadero.add(puerta);

  return puerta;
}

// =========================
// BASE DE UNICEL
// =========================
crearCaja(4.8, 0.25, 3.0, matUnicel, 0, -0.15, 0);
crearCaja(4.05, 0.32, 2.45, matUnicel, 0, 0.08, 0);
crearCaja(3.75, 0.16, 2.25, matBandeja, 0, 0.28, 0);
crearCaja(3.45, 0.12, 1.95, matTierra, 0, 0.42, 0);

// =========================
// ESTRUCTURA PVC
// =========================
const largo = 4.1;
const ancho = 2.5;
const alto = 2.5;
const techo = 3.25;

const x1 = -largo / 2;
const x2 = largo / 2;
const z1 = -ancho / 2;
const z2 = ancho / 2;

// Base
crearTuboEntre(new THREE.Vector3(x1, 0.35, z1), new THREE.Vector3(x2, 0.35, z1));
crearTuboEntre(new THREE.Vector3(x1, 0.35, z2), new THREE.Vector3(x2, 0.35, z2));
crearTuboEntre(new THREE.Vector3(x1, 0.35, z1), new THREE.Vector3(x1, 0.35, z2));
crearTuboEntre(new THREE.Vector3(x2, 0.35, z1), new THREE.Vector3(x2, 0.35, z2));

// Postes
crearTuboEntre(new THREE.Vector3(x1, 0.35, z1), new THREE.Vector3(x1, alto, z1));
crearTuboEntre(new THREE.Vector3(x2, 0.35, z1), new THREE.Vector3(x2, alto, z1));
crearTuboEntre(new THREE.Vector3(x1, 0.35, z2), new THREE.Vector3(x1, alto, z2));
crearTuboEntre(new THREE.Vector3(x2, 0.35, z2), new THREE.Vector3(x2, alto, z2));

// Parte superior rectangular
crearTuboEntre(new THREE.Vector3(x1, alto, z1), new THREE.Vector3(x2, alto, z1));
crearTuboEntre(new THREE.Vector3(x1, alto, z2), new THREE.Vector3(x2, alto, z2));
crearTuboEntre(new THREE.Vector3(x1, alto, z1), new THREE.Vector3(x1, alto, z2));
crearTuboEntre(new THREE.Vector3(x2, alto, z1), new THREE.Vector3(x2, alto, z2));

// Tubo horizontal frontal central
crearTuboEntre(
  new THREE.Vector3(-0.85, alto, z2 + 0.02),
  new THREE.Vector3(0.85, alto, z2 + 0.02)
);

// Techo
crearTuboEntre(new THREE.Vector3(x1, alto, z1), new THREE.Vector3(0, techo, 0));
crearTuboEntre(new THREE.Vector3(x1, alto, z2), new THREE.Vector3(0, techo, 0));
crearTuboEntre(new THREE.Vector3(x2, alto, z1), new THREE.Vector3(0, techo, 0));
crearTuboEntre(new THREE.Vector3(x2, alto, z2), new THREE.Vector3(0, techo, 0));

// Postes centrales
crearTuboEntre(
  new THREE.Vector3(0, 0.35, z2),
  new THREE.Vector3(0, alto, z2)
);

crearTuboEntre(
  new THREE.Vector3(0, 0.35, z1),
  new THREE.Vector3(0, alto, z1)
);

crearTuboEntre(
  new THREE.Vector3(0, alto, z2),
  new THREE.Vector3(0, techo, 0)
);

crearTuboEntre(
  new THREE.Vector3(0, alto, z1),
  new THREE.Vector3(0, techo, 0)
);

crearTuboEntre(
  new THREE.Vector3(-0.7, alto, z2),
  new THREE.Vector3(0.7, alto, z2)
);

// =========================
// CUBIERTA TRANSPARENTE
// =========================
crearCaja(4.2, 2.1, 0.04, matPlastico, 0, 1.45, z1 - 0.03);
crearCaja(4.2, 2.1, 0.04, matPlastico, 0, 1.45, z2 + 0.03);
crearCaja(0.04, 2.1, 2.5, matPlastico, x1 - 0.03, 1.45, 0);
crearCaja(0.04, 2.1, 2.5, matPlastico, x2 + 0.03, 1.45, 0);

// =========================
// VENTANAS
// =========================
crearVentana("ventana1", -1.05, 1.82, z2 + 0.12, "frente");
crearVentana("ventana2", 1.05, 1.82, z2 + 0.12, "frente");

crearVentana("ventana3", -0.9, 1.82, z1 - 0.12, "atras");
crearVentana("ventana4", 0.9, 1.82, z1 - 0.12, "atras");

// Puerta
crearPuertaHuecaFrontal(x1);

// =========================
// SERVOS 3D
// =========================
crearServo(-0.9, 1.88, z2 + 0.16, 0);
crearServo(0.9, 1.88, z2 + 0.16, 0);

crearServo(-0.9, 1.88, z1 - 0.16, Math.PI);
crearServo(0.9, 1.88, z1 - 0.16, Math.PI);

// =========================
// SENSORES 3D
// =========================
crearDHT(-1.8, 1.1, z2 + 0.08);
crearDHT(1.8, 1.1, z2 + 0.08);
crearDHT(-1.8, 1.1, z1 - 0.08);

crearSensorSuelo(-0.9, 0.45, 0.2);
crearSensorSuelo(0.1, 0.45, -0.1);
crearSensorSuelo(0.9, 0.45, 0.25);

crearCableRojo();

// =========================
// FUNCIONES DE INTERFAZ
// =========================
function textoDecimal(valor) {
  if (valor === null || valor === undefined || Number.isNaN(Number(valor))) {
    return "Error";
  }

  return Number(valor).toFixed(1);
}

function textoEntero(valor) {
  if (valor === null || valor === undefined || Number.isNaN(Number(valor))) {
    return "Error";
  }

  return String(valor);
}

function setText(id, value) {
  const el = document.getElementById(id);

  if (el) {
    el.textContent = value;
  }
}

function setVentanasVisual(abiertas) {
  objetivoVentanas = abiertas ? THREE.MathUtils.degToRad(90) : 0;
}

function actualizarPanelSensores(data) {
  setText("temp1", textoDecimal(data.temp1));
  setText("hum1", textoDecimal(data.hum1));

  setText("temp2", textoDecimal(data.temp2));
  setText("hum2", textoDecimal(data.hum2));

  setText("temp3", textoDecimal(data.temp3));
  setText("hum3", textoDecimal(data.hum3));

  setText("soil1", textoEntero(data.soil1));
  setText("soil2", textoEntero(data.soil2));
  setText("soil3", textoEntero(data.soil3));

  setText("mq5", textoEntero(data.mq5));

  setText("modoVentanas", data.ventanaManual ? "Manual" : "Automático");
  setText("estadoVentanas", data.ventanasAbiertas ? "Abiertas" : "Cerradas");
  setText("updatedAt", data.updatedAt || "--");

  setVentanasVisual(Boolean(data.ventanasAbiertas));
}

// =========================
// WEBSOCKET NATIVO
// =========================
let socket = null;
let socketConectado = false;
let reconexionProgramada = false;

function conectarWebSocket() {
  if (socket && socket.readyState === WebSocket.OPEN) {
    return;
  }

  const protocolo = window.location.protocol === "https:" ? "wss" : "ws";
  const url = `${protocolo}://${window.location.host}/ws/web`;

  console.log("Conectando WebSocket:", url);

  socket = new WebSocket(url);

  socket.onopen = () => {
    socketConectado = true;
    reconexionProgramada = false;

    setText("serverStatus", "Conectado");

    console.log("WebSocket conectado");
  };

  socket.onclose = () => {
    socketConectado = false;

    setText("serverStatus", "Desconectado");
    setText("esp32Status", "Desconocido");

    console.warn("WebSocket desconectado");

    if (!reconexionProgramada) {
      reconexionProgramada = true;

      setTimeout(() => {
        reconexionProgramada = false;
        conectarWebSocket();
      }, 2000);
    }
  };

  socket.onerror = (error) => {
    setText("serverStatus", "Error");
    console.error("Error WebSocket:", error);
  };

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);

      console.log("Mensaje recibido:", data);

      if (data.type === "server_status") {
        setText("esp32Status", data.esp32Connected ? "Conectado" : "Desconectado");
        return;
      }

      if (data.type === "sensor_data") {
        actualizarPanelSensores(data);
        return;
      }

      if (data.type === "command_status") {
        if (data.sent === true) {
          console.log("Comando enviado correctamente:", data.cmd);
        } else {
          console.warn("No se pudo enviar comando:", data.error || data.cmd);
        }

        return;
      }

      if (data.type === "error") {
        console.warn("Error recibido del servidor:", data.message);
      }

    } catch (error) {
      console.error("Error procesando mensaje WebSocket:", error);
    }
  };
}

function enviarComando(cmd) {
  if (!socketConectado || !socket || socket.readyState !== WebSocket.OPEN) {
    console.warn("WebSocket no conectado. No se puede enviar:", cmd);
    return;
  }

  socket.send(JSON.stringify({
    type: "command",
    cmd: cmd
  }));
}

// =========================
// BOTONES HTML
// =========================
window.abrirVentanas = function () {
  setVentanasVisual(true);
  setText("estadoVentanas", "Abiertas");
  enviarComando("abrir");
};

window.cerrarVentanas = function () {
  setVentanasVisual(false);
  setText("estadoVentanas", "Cerradas");
  enviarComando("cerrar");
};

// =========================
// ANIMACIÓN
// =========================
function animar() {
  requestAnimationFrame(animar);

  anguloVentanas += (objetivoVentanas - anguloVentanas) * 0.08;

  ventanas.forEach((ventana) => {
    if (ventana.userData.lado === "frente") {
      ventana.rotation.x = -anguloVentanas;
    } else {
      ventana.rotation.x = anguloVentanas;
    }
  });

  controls.update();
  renderer.render(scene, camera);
}

animar();

// =========================
// RESPONSIVE
// =========================
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
});

// =========================
// INICIAR WEBSOCKET DESPUÉS DEL MODELO 3D
// =========================
conectarWebSocket();