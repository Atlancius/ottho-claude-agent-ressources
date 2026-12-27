import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { MARQUE } from "./marque";
import "@fontsource-variable/schibsted-grotesk/wght.css";
import "@fontsource-variable/jetbrains-mono/wght.css";
import "./styles.css";
import "./hud/hud.css";

const racine = document.getElementById("racine");
if (!racine) throw new Error("Élément #racine introuvable dans index.html");

document.title = MARQUE.nom;

createRoot(racine).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
