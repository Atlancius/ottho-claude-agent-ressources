#!/bin/sh
# Vérifie Nod v0.11.4 derrière Traefik. Module « Nod », formation Claude Agent.
# Chaque contrôle dit OK ou ÉCHEC, et le script sort en code 1 dès qu'un contrôle échoue
# (utilisable dans un livrable ou un autre script). Un contrôle impossible à faire est un échec.
#
# Depuis TON ORDINATEUR (aucun jeton nécessaire ; sous Windows, dans Git Bash ou WSL) :
#   sh verifier-nod.sh nod.tondomaine.fr
# Si ton domaine passe par un intermédiaire (Cloudflare, par exemple), ajoute l'adresse IP du VPS :
# sans elle, le contrôle du port 4310 teste cet intermédiaire, pas ton VPS.
#   sh verifier-nod.sh nod.tondomaine.fr --ip 203.0.113.10
# Sur le VPS, dans nod/deployment/self-host/ (ajoute le test avec jeton, sans l'afficher) :
#   sh verifier-nod.sh nod.tondomaine.fr --avec-jeton
#
# Ce que le script attend (lu dans le code de Nod, src/server/access.ts, identique aux tags
# nod-v0.11.1 et nod-v0.11.4) :
#   - /api/health sans jeton : 401 (« Enter your server authentication token. ») ;
#   - /api/health avec le jeton : 200 et {"ok":true} ;
#   - le port 4310 ne répond pas depuis l'extérieur (il n'écoute que sur 127.0.0.1).
# Testé sur VPS le 21/12/2026 avec Nod v0.11.1 : 401 sans jeton, port 4310 sans réponse, {"ok":true} avec le jeton.
# Juste après un démarrage, Traefik peut répondre 404 quelques secondes : attends 10 secondes et relance.

set -u
USAGE="Usage : sh verifier-nod.sh nod.tondomaine.fr [--avec-jeton] [--ip ADRESSE_IP_DU_VPS]"
DOMAINE="${1:?$USAGE}"
shift
HOTE="$DOMAINE"
AVEC_JETON=non
while [ $# -gt 0 ]; do
  case "$1" in
    --avec-jeton) AVEC_JETON=oui ;;
    --ip)
      shift
      HOTE="${1:?$USAGE}"
      ;;
    *)
      echo "$USAGE" >&2
      exit 2
      ;;
  esac
  shift
done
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
# Codes de curl : 7 = connexion refusée, 28 = aucune réponse. Les autres erreurs avant connexion
# (6 = nom introuvable) ne prouvent rien ; après connexion (52, 56...), le port est ouvert.
curl -sS -m 5 --noproxy '*' -o /dev/null "http://$HOTE:4310/" 2>/dev/null
sortie=$?
case "$sortie" in
  7) ok "connexion refusée sur $HOTE, port 4310" ;;
  28) ok "aucune réponse de $HOTE sur le port 4310" ;;
  0|1|8|52|56) echec "le port 4310 répond depuis l'extérieur ($HOTE)" ;;
  6) echec "contrôle impossible : $HOTE est introuvable (DNS)" ;;
  *) echec "contrôle impossible du port 4310 sur $HOTE (curl, code $sortie)" ;;
esac

if [ "$AVEC_JETON" = oui ]; then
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
