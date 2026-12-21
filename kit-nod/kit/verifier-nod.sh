#!/bin/sh
# Vérifie Nod v0.11.1 derrière Traefik. Module « Nod », formation Claude Agent.
# Chaque contrôle dit OK ou ÉCHEC, et le script sort en code 1 dès qu'un contrôle échoue
# (utilisable dans un livrable ou un autre script).
#
# Depuis TON ORDINATEUR (aucun jeton nécessaire) :
#   sh verifier-nod.sh nod.tondomaine.fr
# Sur le VPS, dans nod/deployment/self-host/ (ajoute le test avec jeton, sans l'afficher) :
#   sh verifier-nod.sh nod.tondomaine.fr --avec-jeton
#
# Ce que le script attend (lu dans le code de Nod au tag nod-v0.11.1, src/server/access.ts) :
#   - /api/health sans jeton : 401 (« Enter your server authentication token. ») ;
#   - /api/health avec le jeton : 200 et {"ok":true} ;
#   - le port 4310 ne répond pas depuis l'extérieur (il n'écoute que sur 127.0.0.1).
# Testé sur VPS le 21/12/2026 : 401 sans jeton, port 4310 sans réponse, {"ok":true} avec le jeton.
# Juste après un démarrage, Traefik peut répondre 404 quelques secondes : attends 10 secondes et relance.

set -u
DOMAINE="${1:?Usage : sh verifier-nod.sh nod.tondomaine.fr [--avec-jeton]}"
MODE="${2:-}"
echecs=0
ok()    { echo "   OK : $1"; }
echec() { echo "   ÉCHEC : $1"; echecs=$((echecs + 1)); }

echo "1. Route HTTPS, certificat et jeton exigé"
code=$(curl -sS -m 15 -o /dev/null -w '%{http_code}' "https://$DOMAINE/api/health" 2>/dev/null)
case "$code" in
  401) ok "https://$DOMAINE/api/health sans jeton répond 401" ;;
  000) echec "aucune réponse HTTPS (DNS, certificat ou Traefik) : relis la leçon du sous-domaine" ;;
  404) echec "404 : Traefik ne connaît pas (encore) cette route. Si Nod vient de démarrer, attends 10 secondes et relance ; sinon vérifie les labels, le réseau et le nom de domaine" ;;
  403) echec "403 : Nod refuse cet hôte (NOD_PUBLIC_URL du .env différent de https://$DOMAINE), ou un filtre Traefik bloque avant Nod" ;;
  502|503|504) echec "$code : Traefik route bien, mais ne joint pas Nod (réseau Traefik, conteneur arrêté)" ;;
  200) echec "200 sans jeton : Nod répond sans authentification, arrête et vérifie NOD_AUTH_TOKEN" ;;
  *) echec "code $code au lieu de 401" ;;
esac

echo "2. Le port 4310 reste fermé de l'extérieur"
if curl -sS -m 5 -o /dev/null "http://$DOMAINE:4310/" 2>/dev/null; then
  echec "le port 4310 répond depuis l'extérieur"
else
  ok "pas de réponse sur le port 4310"
fi

if [ "$MODE" = "--avec-jeton" ]; then
  echo "3. /api/health avec le jeton (le jeton passe par l'entrée standard, jamais à l'écran)"
  if [ ! -f .env ]; then
    echec "lance cette option depuis le dossier qui contient le .env de Nod"
  else
    rep=$(grep '^NOD_AUTH_TOKEN=' .env | cut -d= -f2- | sed 's/^/Authorization: Bearer /' \
      | curl -sS -m 15 -H @- "https://$DOMAINE/api/health" 2>/dev/null)
    case "$rep" in
      *'"ok":true'*) ok "réponse {\"ok\":true}" ;;
      *) echec "réponse inattendue (attendu : {\"ok\":true})" ;;
    esac
  fi
fi

echo
if [ "$echecs" -eq 0 ]; then
  echo "Tout est conforme."
else
  echo "$echecs contrôle(s) en échec."
  exit 1
fi
