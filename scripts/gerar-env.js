// Roda no build da Vercel/Netlify: grava wwwroot/env.js com as variáveis de ambiente (nada de chave no Git).
const fs = require("fs"), path = require("path");
const url = process.env.SUPABASE_URL || "", key = process.env.SUPABASE_ANON_KEY || "";
fs.writeFileSync(path.join(__dirname, "..", "wwwroot", "env.js"), `window.ENV = ${JSON.stringify({ SUPABASE_URL: url, SUPABASE_KEY: key })};\n`);
console.log(url ? "env.js gerado com o Supabase configurado." : "SUPABASE_URL vazio: o site sobe em modo demonstração.");
