import React from "react";
import { createRoot } from "react-dom/client";
import qrcode from "qrcode-generator";
import "./estilos.css";
import { App, Boundary } from "./App";

// O código do QR Code (PIX e produtos) procura a biblioteca em window.qrcode
window.qrcode = qrcode;

createRoot(document.getElementById("root")).render(
  <Boundary>
    <App />
  </Boundary>
);

// Abertura: some depois que a loja aparece (fica pelo menos 1,1 s na tela)
const abertura = document.getElementById("abertura");
if (abertura) {
  const resto = Math.max(0, 1100 - (Date.now() - (window.__t0 || Date.now())));
  setTimeout(() => {
    abertura.classList.add("sair");
    setTimeout(() => abertura.remove(), 600);
  }, resto);
}

// "Instalar o app": o Android avisa quando o site pode ser instalado
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  window.__instalarApp = e;
  window.dispatchEvent(new Event("farmaura-instalavel"));
});
