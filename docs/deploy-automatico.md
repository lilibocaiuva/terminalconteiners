# Deploy automático (publicar sozinho a cada merge na `main`)

Hoje a publicação é manual: depois de cada merge, alguém roda `npx vercel --prod` no computador onde a Vercel está logada (README, "Publicar uma nova versão").
O motivo é que o projeto da Vercel está na conta do Jorge e o repositório está na conta da Lígia. A Vercel não conseguiu ligar um ao outro (diário, J7).
Há dois caminhos. Os dois dependem da Lígia, porque só a dona do repositório pode autorizar a Vercel ou criar segredos nele.

## Caminho 1 — Integração da Vercel com o GitHub (mais simples)
1. **Lígia:** em https://github.com/apps/vercel → *Install* (ou *Configure*), escolher a conta `lilibocaiuva` e liberar **só** o repositório `terminalconteiners`.
2. **Jorge:** na Vercel, projeto → *Settings → Git → Connect Git Repository* → `lilibocaiuva/terminalconteiners`, ramo de produção `main`.
3. **Jorge:** em *Settings → Environment Variables* (Production), criar `SUPABASE_URL` e `SUPABASE_ANON_KEY`, os mesmos valores usados hoje no `--build-env`. **Só a chave `anon`**, nunca a `service_role`.
4. Pronto: cada merge na `main` publica sozinho, e cada PR ganha um link de pré-visualização.

## Caminho 2 — Workflow do GitHub Actions com o segredo `VERCEL_TOKEN`
Use este caminho se a Lígia não quiser instalar o app da Vercel.
1. **Jorge:** criar um token em https://vercel.com/account/tokens (escopo: só este projeto, se a Vercel oferecer) e mandar para a Lígia **por um canal privado**, nunca no grupo nem no repositório.
2. **Lígia:** no repositório, *Settings → Secrets and variables → Actions → New repository secret*, criar três segredos:
   - `VERCEL_TOKEN` = o token que o Jorge mandou;
   - `VERCEL_ORG_ID` e `VERCEL_PROJECT_ID` = os valores do arquivo `.vercel/project.json`, que está no computador do Jorge (não está no Git).
3. **Jorge:** criar as variáveis de ambiente na Vercel, como no passo 3 do caminho 1.
4. Acrescentar o arquivo `.github/workflows/deploy.yml` abaixo. Ele só funciona depois que os segredos existirem; por isso **não** foi incluído no repositório.

```yaml
name: Deploy na Vercel
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    env:
      VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
      VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: node tests/calc.test.js
      - run: npx vercel pull --yes --environment=production --token=${{ secrets.VERCEL_TOKEN }}
      - run: npx vercel build --prod --token=${{ secrets.VERCEL_TOKEN }}
      - run: npx vercel deploy --prebuilt --prod --token=${{ secrets.VERCEL_TOKEN }}
```

## Mensagem para a Lígia (copiar e colar)
> Oi, Lígia! O sistema está publicado em https://lumeconsultoria.vercel.app, mas hoje eu publico na mão a cada merge, porque o projeto da Vercel está na minha conta e o repositório na sua.
> Para publicar sozinho a cada merge, preciso de uma destas duas coisas (leva uns 3 minutos):
> 1) **Mais fácil:** abrir https://github.com/apps/vercel → Install/Configure → conta lilibocaiuva → liberar só o repositório terminalconteiners. Depois eu ligo o projeto na Vercel.
> 2) **Ou:** criar três segredos em Settings → Secrets and variables → Actions do repositório: VERCEL_TOKEN, VERCEL_ORG_ID e VERCEL_PROJECT_ID. Eu te mando os valores no privado.
> Não precisa mexer em mais nada; o passo a passo está em docs/deploy-automatico.md. Valeu!
