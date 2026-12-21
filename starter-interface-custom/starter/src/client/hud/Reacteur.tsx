import { useEffect, useRef, useState } from "react";
import type { VuePresence } from "../presence";
import { Presence } from "../composants/Presence";
import { allure } from "./allure";

/**
 * Le réacteur : la braise de l'agent, rendue en WebGL 2 par un seul shader écrit pour ce starter.
 * Une sphère de braise dont la croûte se fend de veines incandescentes, une couronne de flammes,
 * et une lumière qui suit l'état de l'agent (acier quand le modèle réfléchit, braise quand un outil tourne,
 * or qui bat quand il attend ton accord, cendre à l'arrêt).
 *
 * Aucune bibliothèque, aucun fichier chargé : la CSP du starter (`default-src 'self'`) tient.
 * Sans WebGL 2, ou avec un shader qui ne compile pas, la braise SVG prend le relais.
 * Mouvement réduit : une seule image, redessinée quand l'état change.
 * Technique inspirée de l'orbe « Ember Orb » de Scrolltide (raymarching d'une sphère bruitée, liseré, tonemap) :
 * aucune ligne reprise, le code Scrolltide n'est pas redistribuable.
 */

const SOMMETS = `#version 300 es
void main() {
  float x = float((gl_VertexID & 1) << 2);
  float y = float((gl_VertexID & 2) << 1);
  gl_Position = vec4(x - 1.0, y - 1.0, 0.0, 1.0);
}`;

const FRAGMENTS = `#version 300 es
precision highp float;
uniform vec2 u_res;
uniform float u_t;
uniform float u_energie;
uniform vec3 u_chaud;
uniform vec3 u_tiede;
uniform float u_pouls;
uniform float u_eclat;
out vec4 sortie;

const float RAYON = 0.5;

// Hachage entier : les coins du réseau sont des entiers, on les hache comme tels.
uint melange(uvec3 v) {
  v = v * 747796405u + 2891336453u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v.x ^ v.y ^ v.z;
}
float hache(vec3 p) { return float(melange(uvec3(ivec3(p) + 32768))) / 4294967295.0; }

float bruit(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  vec3 u = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(hache(i), hache(i + vec3(1, 0, 0)), u.x), mix(hache(i + vec3(0, 1, 0)), hache(i + vec3(1, 1, 0)), u.x), u.y);
  float b = mix(mix(hache(i + vec3(0, 0, 1)), hache(i + vec3(1, 0, 1)), u.x), mix(hache(i + vec3(0, 1, 1)), hache(i + vec3(1, 1, 1)), u.x), u.y);
  return mix(a, b, u.z);
}

float fbm(vec3 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * bruit(p);
    p = p * 2.03 + vec3(17.1, 9.2, 4.7);
    a *= 0.5;
  }
  return s / 0.9375;
}

mat3 tourne(float a) {
  float s = sin(a), c = cos(a);
  return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
}

float forme(vec3 p, float t) {
  vec3 q = tourne(t * 0.08) * p;
  return length(p) - RAYON - 0.035 * (fbm(q * 2.2 + t * 0.05) - 0.5);
}

vec3 normale(vec3 p, float t) {
  vec2 e = vec2(0.0015, 0.0);
  return normalize(vec3(
    forme(p + e.xyy, t) - forme(p - e.xyy, t),
    forme(p + e.yxy, t) - forme(p - e.yxy, t),
    forme(p + e.yyx, t) - forme(p - e.yyx, t)));
}

// Étincelles : des points qui quittent la couronne et s'éteignent en s'éloignant.
float etincelles(vec2 uv, float t, float e) {
  float a = atan(uv.y, uv.x) / 6.2832 + 0.5;
  float s = 0.0;
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float n = 36.0 + fk * 17.0;
    float cellule = floor(a * n);
    float h = hache(vec3(cellule, fk, 7.0));
    float phase = fract(h * 13.7 + t * (0.05 + 0.09 * h) * (0.4 + 1.4 * e));
    float rr = 0.315 + phase * 0.17;
    float ac = (cellule + 0.5 + (hache(vec3(cellule, fk, 3.0)) - 0.5) * 0.6) / n;
    vec2 p = vec2(cos((ac - 0.5) * 6.2832), sin((ac - 0.5) * 6.2832)) * rr;
    vec2 d = uv - p;
    float vie = (1.0 - phase) * step(mix(0.82, 0.35, e), hache(vec3(cellule, fk, 11.0)));
    s += exp(-dot(d, d) * 52000.0) * vie;
  }
  return s;
}

vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
  float e = clamp(u_energie, 0.0, 1.0);
  float t = u_t * (0.35 + 1.1 * e);
  float bat = u_pouls * (0.5 + 0.5 * sin(u_t * 6.2832 * 1.1));
  float chauffe = (0.25 + 1.35 * e) * (1.0 + 0.55 * bat);

  vec3 ro = vec3(0.0, 0.0, 3.0);
  vec3 rd = normalize(vec3(uv, -1.9));
  vec3 col = vec3(0.0);
  float alpha = 0.0;

  // Sphère englobante : les pixels hors du cœur ne paient qu'une équation du second degré.
  float b = dot(ro, rd);
  float c = dot(ro, ro) - (RAYON + 0.05) * (RAYON + 0.05);
  float h = b * b - c;
  if (h > 0.0) {
    float d = -b - sqrt(h);
    float fin = -b + sqrt(h);
    bool touche = false;
    for (int i = 0; i < 40; i++) {
      float s = forme(ro + rd * d, t);
      if (s < 0.001) { touche = true; break; }
      d += s * 0.9;
      if (d > fin) break;
    }
    if (touche) {
      vec3 p = ro + rd * d;
      vec3 n = normale(p, t);
      vec3 q = tourne(t * 0.08) * p;
      float ndv = clamp(dot(n, -rd), 0.0, 1.0);
      // Veines : la croûte se fend là où le bruit passe par sa valeur moyenne.
      float v = fbm(q * 3.8 + vec3(0.0, t * 0.12, t * 0.05));
      float veine = pow(smoothstep(0.93, 1.0, 1.0 - abs(v * 2.0 - 1.0)), 1.4);
      float braise = smoothstep(0.35, 0.9, fbm(q * 1.6 - t * 0.04));
      vec3 lumiere = normalize(vec3(0.5, 0.75, 0.8));
      float diffus = clamp(dot(n, lumiere), 0.0, 1.0);
      vec3 croute = mix(vec3(0.028, 0.013, 0.01), vec3(0.085, 0.036, 0.022), braise) * (0.35 + 0.65 * diffus);
      vec3 feu = mix(u_tiede, u_chaud, veine * veine * veine) * veine * 1.7 * chauffe;
      vec3 coeur = u_tiede * pow(ndv, 5.0) * braise * 0.45 * chauffe;
      vec3 lisere = u_tiede * pow(1.0 - ndv, 2.6) * (0.5 + 1.4 * e) * (1.0 + 0.6 * bat);
      col = croute + feu + coeur + lisere;
      alpha = 1.0;
    }
  }

  // Couronne : des langues de feu tout autour, plus longues quand l'agent travaille.
  float r = length(uv);
  float bord = 0.31;
  float hors = max(r - bord, 0.0);
  float angle = atan(uv.y, uv.x);
  float langues = fbm(vec3(cos(angle) * 2.4, sin(angle) * 2.4, u_t * (0.25 + 0.6 * e)) + hors * 3.0);
  float couronne = exp(-hors * mix(26.0, 8.5, e)) * (0.35 + 1.1 * langues) * (0.12 + 0.95 * e) * (1.0 + 0.7 * bat);
  // Fondu vers le bord de la toile : la couronne ne dessine jamais le carré du canvas.
  float fondu = smoothstep(0.5, 0.36, r);
  // Un outil qui démarre fait jaillir une gerbe : l'éclat multiplie les étincelles un court instant.
  float points = etincelles(uv, u_t, max(e, u_eclat)) * (0.25 + 1.1 * e) * (1.0 + 2.5 * u_eclat);
  vec3 halo = (u_tiede * couronne + u_chaud * u_eclat * exp(-hors * 7.0) * 0.9 + mix(u_tiede, u_chaud, 0.6) * points * 1.6) * fondu;
  col += halo * (1.0 - alpha);

  col = aces(col * 1.15);
  col += (hache(vec3(gl_FragCoord.xy, 3.0)) - 0.5) / 255.0;
  float a = max(alpha, clamp(max(col.r, max(col.g, col.b)) * 1.4, 0.0, 1.0));
  sortie = vec4(col, a);
}`;

type Props = {
  vue: VuePresence;
  /** Change de valeur à chaque événement marquant (outil lancé, fin de run) : un éclat de lumière. */
  eclat?: number;
  /** Taille maximale du dessin, en pixels physiques (le cœur reste net sans écraser le processeur). */
  definitionMax?: number;
  className?: string;
};

const MOUVEMENT_REDUIT = "(prefers-reduced-motion: reduce)";

export function Reacteur({ vue, eclat = 0, definitionMax = 760, className }: Props) {
  const toile = useRef<HTMLCanvasElement>(null);
  const [repli, setRepli] = useState(false);
  // La boucle lit l'état courant par ces références : pas de nouveau contexte WebGL à chaque changement.
  const cible = useRef(allure(vue.presence));
  const eclatRef = useRef({ valeur: eclat, force: 0 });
  const redessiner = useRef<() => void>(() => undefined);

  useEffect(() => {
    cible.current = allure(vue.presence);
    redessiner.current();
  }, [vue.presence]);

  useEffect(() => {
    if (eclatRef.current.valeur !== eclat) eclatRef.current = { valeur: eclat, force: 1 };
  }, [eclat]);

  useEffect(() => {
    const canvas = toile.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) {
      setRepli(true);
      return;
    }
    const compiler = (genre: number, source: string) => {
      const s = gl.createShader(genre);
      if (!s) return null;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    };
    const vs = compiler(gl.VERTEX_SHADER, SOMMETS);
    const fs = compiler(gl.FRAGMENT_SHADER, FRAGMENTS);
    const programme = gl.createProgram();
    if (!vs || !fs || !programme) {
      setRepli(true);
      return;
    }
    gl.attachShader(programme, vs);
    gl.attachShader(programme, fs);
    gl.linkProgram(programme);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(programme, gl.LINK_STATUS)) {
      setRepli(true);
      return;
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.useProgram(programme);
    const u = (nom: string) => gl.getUniformLocation(programme, nom);
    const uRes = u("u_res");
    const uT = u("u_t");
    const uEnergie = u("u_energie");
    const uChaud = u("u_chaud");
    const uTiede = u("u_tiede");
    const uPouls = u("u_pouls");
    const uEclat = u("u_eclat");

    const reduit = window.matchMedia(MOUVEMENT_REDUIT);
    // État lissé : la lumière glisse vers la cible au lieu de sauter.
    const courant = { ...cible.current, chaud: [...cible.current.chaud], tiede: [...cible.current.tiede], pouls: cible.current.pouls ? 1 : 0 };
    let raf = 0;
    let depart = performance.now();
    let precedent = depart;

    const dimensionner = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const cote = Math.max(1, Math.min(Math.round(canvas.clientWidth * dpr), definitionMax));
      const haut = Math.max(1, Math.min(Math.round(canvas.clientHeight * dpr), definitionMax));
      if (canvas.width !== cote || canvas.height !== haut) {
        canvas.width = cote;
        canvas.height = haut;
      }
    };

    const dessiner = (temps: number, pas: number) => {
      const c = cible.current;
      const k = Math.min(1, pas * 3);
      courant.energie += (c.energie - courant.energie) * k;
      for (let i = 0; i < 3; i++) {
        courant.chaud[i]! += (c.chaud[i]! - courant.chaud[i]!) * k;
        courant.tiede[i]! += (c.tiede[i]! - courant.tiede[i]!) * k;
      }
      courant.pouls += ((c.pouls ? 1 : 0) - courant.pouls) * k;
      eclatRef.current.force = Math.max(0, eclatRef.current.force - pas * 1.6);
      dimensionner();
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uT, temps);
      gl.uniform1f(uEnergie, courant.energie);
      gl.uniform3f(uChaud, courant.chaud[0]!, courant.chaud[1]!, courant.chaud[2]!);
      gl.uniform3f(uTiede, courant.tiede[0]!, courant.tiede[1]!, courant.tiede[2]!);
      gl.uniform1f(uPouls, courant.pouls);
      gl.uniform1f(uEclat, eclatRef.current.force);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const image = (maintenant: number) => {
      const pas = Math.min((maintenant - precedent) / 1000, 0.1);
      precedent = maintenant;
      dessiner((maintenant - depart) / 1000, pas);
      raf = requestAnimationFrame(image);
    };
    const arreter = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
    const figer = () => {
      arreter();
      // Une image, l'état cible atteint d'un coup : aucun mouvement.
      dessiner(7, 1);
    };
    const jouer = () => {
      if (raf) return;
      precedent = performance.now();
      raf = requestAnimationFrame(image);
    };
    const mettreAJour = () => {
      if (reduit.matches) figer();
      else if (document.hidden) arreter();
      else jouer();
    };
    redessiner.current = () => {
      if (reduit.matches) figer();
    };
    const observateur = new ResizeObserver(() => {
      if (!raf) figer();
    });
    observateur.observe(canvas);
    reduit.addEventListener("change", mettreAJour);
    document.addEventListener("visibilitychange", mettreAJour);
    depart = performance.now();
    mettreAJour();

    return () => {
      arreter();
      redessiner.current = () => undefined;
      observateur.disconnect();
      reduit.removeEventListener("change", mettreAJour);
      document.removeEventListener("visibilitychange", mettreAJour);
      gl.deleteProgram(programme);
      gl.deleteVertexArray(vao);
    };
  }, [definitionMax]);

  return (
    <div className={`reacteur ${vue.presence} ${className ?? ""}`}>
      {repli ? (
        <Presence vue={vue} taille="grande" avecTexte={false} />
      ) : (
        <canvas ref={toile} className="reacteur-toile" aria-hidden="true" />
      )}
    </div>
  );
}
