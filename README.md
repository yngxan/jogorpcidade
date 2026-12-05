# Reinos da Muralha · Mundo 3D PS1 Dark Fantasy

Jogo web 3D em Three.js com estética **PS1 HD / Dark Fantasy** (Solaris × Umbra divididos por uma Muralha com Prefeitura central, vaguinhas clicáveis, rotina automática de Escola/Trabalho, skins especiais e site oficial).

## Como rodar no seu PC (zero `npm install`!)

Só precisa ter **Node.js** instalado (v18+):

```bash
git clone https://github.com/yngxan/jogorpcidade.git
cd jogorpcidade
node server.mjs
```

Depois abra no navegador:
- **Mundo 3D (Jogo):** http://127.0.0.1:4177/
- **Site Oficial:** http://127.0.0.1:4177/site/
- **Vitrine 3D (Skins, Pets e Armas):** http://127.0.0.1:4177/catalogo-3d.html

## Estrutura dos arquivos

- `index.html` + `main.js` — entrada do Mundo 3D, HUD, câmera livre, tutorial e diálogo do Prefeito
- `mapa.js` — 2 cidades (Solaris × Umbra), Prefeitura monumental, Muralha destrutível, 48 lotes/vaguinhas e rotina dos personagens
- `personagens.js` — Guerreiro e Mago Anime PS1 (Masculino/Feminino, cabelos estilo Kingdom Hearts, Nv. 1 e Nv. 10)
- `skins3d.js` + `catalogo-3d.html` — Skins especiais (Esqueleto, Espectro, Cavaleiro Abissal, Templário Solaris, Prefeito), 6 pets e 4 armas
- `quarto.js` — quartinho Dark Fantasy PS1 do morador
- `economia.js` — hash determinístico do `@`, trabalhos, escola, evolução da casa e Carteira PNG
- `ps1.js` — shader PS1 HD, texturas procedurais e iluminação + pós-processo (bloom, grade, vinheta, god rays/flare, onda, calor, CRT/VHS)
- `vfx.js` — sistema de partículas PS1 (fogo, cristal, brasas, vagalumes, poeira, cliques, XP, moedas, level up, guerra)
- `site/` — Site Oficial (landing page, Censo/@, Carteira PNG, Loja Pix demo e Parcerias)

## Controles de VFX

- **Cinemática:** toca sozinha na 1ª visita (botão **Pular ⏭**). Ver de novo: tecla **C**, botão no painel ⚙ Demo ou `?cinematica=1` na URL. **ESC** sai.
- **Modo de tela:** tecla **V** alterna PS1 → CRT → VHS.

## Fluxo pra trabalhar em equipe sem conflito

1. Antes de começar, atualize a `main`:
   ```bash
   git checkout main
   git pull
   ```
2. Crie sua branch com seu nome + tarefa:
   ```bash
   git checkout -b joao-novas-skins
   ```
3. Faça suas alterações, salve e suba:
   ```bash
   git add .
   git commit -m "feat: descreva o que mudou"
   git push -u origin joao-novas-skins
   ```
4. Abra um **Pull Request** no GitHub pra juntar na `main`.
