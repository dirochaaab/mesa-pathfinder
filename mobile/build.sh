#!/usr/bin/env bash
# Gera a chave de assinatura e o APK do Mesa Pathfinder (feito para rodar no GitHub Actions).
# Uso:  bash mobile/build.sh gerar-chave   |   bash mobile/build.sh gerar-apk
set -euo pipefail

ACAO="${1:-gerar-apk}"
cd "$(dirname "$0")"
ROOT="$(cd .. && pwd)"
APP_ID="com.mesapathfinder.app"
KS_FILE="mesa.keystore"
KS_ALIAS="mesa"
KS_PASS="mesapathfinder"   # chave pessoal, só para instalar o app direto no celular (fora da Play Store)
EM_CI="${GITHUB_ACTIONS:-}"

resumo() {
  echo "$1"
  if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then echo "$1" >> "$GITHUB_STEP_SUMMARY"; fi
}

erro() {
  resumo "❌ $1"
  exit 1
}

garantir_chave() {
  if [ -f "$KS_FILE" ]; then return; fi
  echo "Criando a chave de assinatura (só acontece na primeira vez)..."
  keytool -genkeypair -noprompt -keystore "$KS_FILE" -storetype PKCS12 -alias "$KS_ALIAS" \
    -keyalg RSA -keysize 2048 -validity 36500 -storepass "$KS_PASS" -keypass "$KS_PASS" \
    -dname "CN=Mesa Pathfinder, O=Mesa Pathfinder, C=BR"
  if [ -n "$EM_CI" ]; then
    git config user.name "github-actions[bot]"
    git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
    git add "$KS_FILE"
    git commit -m "Adiciona a chave de assinatura do APK"
    git push origin HEAD
  fi
}

impressao() {  # $1 = SHA1 ou SHA256
  keytool -list -v -keystore "$KS_FILE" -storepass "$KS_PASS" -alias "$KS_ALIAS" 2>/dev/null \
    | grep -m1 "$1:" | sed -E "s/^[[:space:]]*$1:[[:space:]]*//"
}

if [ "$ACAO" = "gerar-chave" ]; then
  garantir_chave
  resumo "### Impressões digitais da chave do app"
  resumo "Copie o **SHA-1** abaixo e cadastre no Firebase (Configurações do projeto → seu app Android → Adicionar impressão digital)."
  resumo ""
  resumo "SHA-1:"
  resumo '```'
  resumo "$(impressao SHA1)"
  resumo '```'
  resumo "SHA-256:"
  resumo '```'
  resumo "$(impressao SHA256)"
  resumo '```'
  exit 0
fi

[ "$ACAO" = "gerar-apk" ] || erro "Ação desconhecida: $ACAO"

# ---------- conferências antes de gastar tempo compilando ----------
[ -f "$KS_FILE" ] || erro "Ainda não existe a chave do app. Rode primeiro a ação 'gerar-chave'."
[ -f google-services.json ] || erro "Falta o arquivo mobile/google-services.json (baixe no Firebase e envie para a pasta mobile do repositório)."

SHA1_HEX="$(impressao SHA1 | tr -d ':' | tr 'A-Z' 'a-z')"
node -e '
const j = require("./google-services.json");
const appId = process.argv[1], sha1 = process.argv[2];
const clients = j.client || [];
const doApp = clients.filter(c => c.client_info && c.client_info.android_client_info && c.client_info.android_client_info.package_name === appId);
if (!doApp.length) { console.log("PACOTE"); process.exit(1); }
const oauth = doApp.flatMap(c => c.oauth_client || []);
if (!oauth.some(o => o.client_type === 3)) { console.log("WEB"); process.exit(1); }
if (!oauth.some(o => o.client_type === 1 && String(o.android_info && o.android_info.certificate_hash).toLowerCase() === sha1)) { console.log("SHA"); process.exit(1); }
' "$APP_ID" "$SHA1_HEX" > /tmp/check.txt || {
  case "$(cat /tmp/check.txt)" in
    PACOTE) erro "O google-services.json não é do pacote $APP_ID. No Firebase, registre o app Android com exatamente esse nome de pacote." ;;
    WEB)    erro "O google-services.json não tem o login Google. Ative o Google em Authentication → Método de login e baixe o arquivo de novo." ;;
    SHA)    erro "O SHA-1 da chave deste projeto não está no google-services.json. Cadastre o SHA-1 no Firebase e baixe o arquivo de novo." ;;
    *)      erro "Não consegui ler o google-services.json." ;;
  esac
}

# ---------- o site vai DENTRO do APK (sem Lovable); se não compilar, cai no modo remoto ----------
MODO="embutido"
[ "${MESA_MODO:-}" = "remoto" ] && MODO="remoto"
if [ "$MODO" = "embutido" ]; then
  if bash site.sh > /tmp/site.log 2>&1; then
    tail -2 /tmp/site.log
    node -e 'const fs=require("fs");const c=JSON.parse(fs.readFileSync("capacitor.config.json","utf8"));delete c.server;fs.writeFileSync("capacitor.config.json",JSON.stringify(c,null,2));'
  else
    MODO="remoto"
    git checkout -- www 2> /dev/null || true
    git clean -fdq -- www 2> /dev/null || true
    resumo "⚠️ O site não compilou para dentro do app. Gerei o APK no modo antigo (ele carrega o site publicado no Lovable). Mande este erro para ser corrigido:"
    resumo '```'
    resumo "$(tail -25 /tmp/site.log)"
    resumo '```'
  fi
fi

CAP="$(node -p "require('$ROOT/package.json').dependencies['@capacitor/core'] || ''")"
PLUG="$(node -p "require('$ROOT/package.json').dependencies['@capacitor-firebase/authentication'] || ''")"
FIREBASE_V="$(node -p "require('$ROOT/package.json').dependencies['firebase'] || ''")"
[ -n "$CAP" ] && [ -n "$PLUG" ] && [ -n "$FIREBASE_V" ] || erro "O package.json não tem firebase/capacitor. Aplique a migração (migracao.zip) primeiro."

# ---------- projeto Android novo a cada build (sempre combinando com as versões do site) ----------
rm -rf node_modules android package.json package-lock.json assets
npm init -y > /dev/null
npm install --no-audit --no-fund \
  "@capacitor/core@$CAP" "@capacitor/cli@$CAP" "@capacitor/android@$CAP" \
  "@capacitor-firebase/authentication@$PLUG" "firebase@$FIREBASE_V"
npx cap add android

cp google-services.json android/app/google-services.json

# o plugin precisa desta variável para incluir o login Google
if ! grep -q "rgcfaIncludeGoogle" android/variables.gradle; then
  sed -i '0,/^ext {/s//ext {\n    rgcfaIncludeGoogle = true/' android/variables.gradle
fi
grep -q "rgcfaIncludeGoogle" android/variables.gradle || erro "Não consegui editar android/variables.gradle."

# o plugin do Google Services precisa estar ligado (o template do Capacitor já traz; conferimos)
if ! grep -q "com.google.gms:google-services" android/build.gradle; then
  sed -i "0,/dependencies {/s//dependencies {\n        classpath 'com.google.gms:google-services:4.4.2'/" android/build.gradle
fi
grep -q "com.google.gms:google-services" android/build.gradle || erro "Não consegui ligar o Google Services em android/build.gradle."
if ! grep -q "com.google.gms.google-services" android/app/build.gradle; then
  echo "apply plugin: 'com.google.gms.google-services'" >> android/app/build.gradle
fi

sed -i "s/versionCode 1/versionCode ${GITHUB_RUN_NUMBER:-1}/" android/app/build.gradle || true

# ícone do app (se falhar, segue com o ícone padrão)
mkdir -p assets
cp "$ROOT/src/assets/app-icon.png" assets/icon-only.png
npx --yes @capacitor/assets generate --android --iconBackgroundColor '#1b1512' --iconBackgroundColorDark '#1b1512' \
  || echo "Aviso: não foi possível gerar os ícones; usando o ícone padrão."

npx cap sync android

# ---------- compilar e assinar ----------
( cd android && chmod +x gradlew && ./gradlew assembleRelease --no-daemon --console=plain )

UNSIGNED="android/app/build/outputs/apk/release/app-release-unsigned.apk"
[ -f "$UNSIGNED" ] || erro "O Gradle terminou, mas não achei o APK em $UNSIGNED."

BT="$(ls -d "${ANDROID_HOME:?ANDROID_HOME não definido}"/build-tools/* | sort -V | tail -1)"
"$BT/zipalign" -f -p 4 "$UNSIGNED" aligned.apk
"$BT/apksigner" sign --ks "$KS_FILE" --ks-pass "pass:$KS_PASS" --ks-key-alias "$KS_ALIAS" --out mesa-pathfinder.apk aligned.apk
"$BT/apksigner" verify mesa-pathfinder.apk
rm -f aligned.apk

resumo "✅ APK gerado: mesa-pathfinder.apk (modo: $MODO)"
[ "$MODO" = "embutido" ] && resumo "O site está dentro do APK: não depende do Lovable."
if [ -n "$EM_CI" ]; then
  TAG="apk-${GITHUB_RUN_NUMBER}"
  gh release create "$TAG" mesa-pathfinder.apk \
    --title "Mesa Pathfinder — APK #${GITHUB_RUN_NUMBER}" \
    --notes "APK assinado. Baixe no celular e instale (o Android pede para permitir instalar de fontes desconhecidas)."
  resumo "Baixe em **Releases** (lado direito da página inicial do repositório): $TAG"
fi
