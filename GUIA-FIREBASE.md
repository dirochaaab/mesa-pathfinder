# Mesa Pathfinder — Firebase + APK

## O que mudou
- Login com Google e dados (mesas, jogadores, fichas) agora ficam no **Firebase** (Authentication + Firestore). As telas não usam mais o Supabase.
- O **app Android** leva o site **dentro do próprio APK**, com o **login Google nativo** (é isso que faz o login funcionar fora do navegador). Ele não abre endereço nenhum e não passa pelo Lovable. Para atualizar o app depois de mudar o site, gere o APK de novo.
- Mesas e fichas que já existiam no Supabase **não migram sozinhas**. A ficha pode ser recuperada com o botão "Importar ficha anterior".

## Parte 1 — Firebase (console.firebase.google.com)
1. Criar projeto (pode desligar o Google Analytics).
2. **Authentication** → Começar → Método de login → **Google** → Ativar → escolher o e-mail de suporte → Salvar.
3. Authentication → **Configurações** → Domínios autorizados → Adicionar `mesa-pathfinder.lovable.app`.
4. **Firestore Database** → Criar banco → local `southamerica-east1` (São Paulo) → modo de produção.
5. Firestore → **Regras** → apagar tudo, colar o conteúdo do arquivo `firestore.rules` → **Publicar**.
6. Engrenagem → Configurações do projeto → Seus apps → ícone **`</>`** (Web) → dar um apelido → Registrar → copiar o `firebaseConfig`.

## Parte 2 — Aplicar no GitHub (dá para fazer pelo celular)
1. No repositório: Add file → Create new file → nome `.github/workflows/mesa.yml` → colar o conteúdo de `mesa-workflow.yml` → Commit.
2. Add file → Upload files → enviar `migracao.zip` → Commit changes. Na aba **Actions**, o fluxo "Mesa Pathfinder" descompacta tudo, instala as dependências e apaga o zip (uns 2 minutos). Espere ficar verde.
3. O arquivo `src/lib/firebase-config.ts` já vem preenchido com o app Web do projeto `meu-casamento-ce01b`. Se o login acusar `auth/invalid-api-key`, abra o arquivo (lápis) e confira a `apiKey` com a do Firebase (Configurações do projeto → Seus apps → app Web).
4. (Opcional, mas ajuda a testar antes do APK) No Lovable: esperar sincronizar e clicar em **Publish → Update**.
5. (Opcional) Testar em https://mesa-pathfinder.lovable.app: entrar com Google, criar uma mesa. O APK não depende disso.

## Parte 3 — APK
1. GitHub → Actions → **Mesa Pathfinder** → Run workflow → ação `gerar-chave`. Abra a execução e copie o **SHA-1** que aparece no resumo (Summary).
2. Firebase → Configurações do projeto → Seus apps → Adicionar app → **Android** → nome do pacote exatamente `com.mesapathfinder.app` → colar o SHA-1 → Registrar → baixar o **google-services.json**. (O login Google precisa estar ativado antes, senão o arquivo sai incompleto.)
3. GitHub → pasta `mobile` → Add file → Upload files → enviar o `google-services.json`.
4. Actions → Run workflow → ação `gerar-apk` (uns 10 minutos). Depois: página inicial do repositório → **Releases** → baixar `mesa-pathfinder.apk` e instalar (o Android pede para permitir "fontes desconhecidas").

## Sem a marca do Lovable
- O APK embutido não mostra endereço, barra do navegador nem o selo "Edit with Lovable" (o selo é colocado pelo Lovable no site publicado; só some no plano pago, mas dentro do APK ele nem existe).
- Se o site não compilar para dentro do app, o fluxo gera o APK no modo antigo (carrega o site do Lovable) e avisa com ⚠️ no resumo da execução, junto com o erro. Nesse caso, a marca volta. Mande o erro para ser corrigido.
- Quando o APK estiver funcionando, dá para tirar o site do ar: Lovable → Publish → Edit settings → **Unpublish** (ou Project settings → Unpublish project). O código continua no GitHub, que é o dono do projeto.

## Cuidados
- A chave do app (`mobile/mesa.keystore`) fica no repositório. Mantenha o repositório **privado** e não apague a chave: trocar a chave exige cadastrar o SHA-1 de novo e desinstalar o app.
- O modo antigo (carregar do Lovable) só é usado como reserva. Para forçar esse modo, o endereço fica em `server.url` de `mobile/capacitor.config.json`.
- O plano gratuito do Firebase (Spark) basta: o projeto não usa Cloud Functions.
- Cada ficha precisa caber em cerca de 1 MB (o retrato já é reduzido pela própria ficha).

## Se algo der errado
- `auth/unauthorized-domain` ao entrar → passo 3 da Parte 1.
- "Erro ao salvar" ou mesa que não abre → regras do Firestore não publicadas (passo 5 da Parte 1).
- Login falha só no APK → conferir pacote, SHA-1 e se o `google-services.json` é o mais recente.
- O fluxo do APK para com uma mensagem ❌ no resumo da execução: ela diz exatamente o que falta.
