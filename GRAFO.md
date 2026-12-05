# Grafo: reinos-da-muralha

_Gerado por `CLAUDE CODE/tools/grafo.py` em 2026-12-04. Para atualizar: `python "CLAUDE CODE/tools/grafo.py" <pasta>`. Só a seção MANUAL é escrita à mão._

## Como usar este grafo
1. Leia **Sistemas** (seção manual) para achar a parte certa.
2. Vá em **Arquivos** para ver o tamanho, as funções e quem usa quem.
3. Só então use Grep/Read no arquivo, lendo só o trecho necessário.

<!-- MANUAL -->
## Sistemas (escrito à mão)
_(ainda não descrito: o que cada parte faz e onde mexer para cada tarefa)_
<!-- /MANUAL -->

## Documentos
- `site/DESIGN.md` (96 linhas)

## Mapa das pastas (quem usa quem)
```mermaid
graph LR
  P0["."]
  P1["vendor"]
  P0 -->|6| P1
```

## Centros (módulos mais usados)
- `vendor/three.module.min.js` ← usado por 6
- `ps1.js` ← usado por 5
- `mapa.js` ← usado por 1
- `personagens.js` ← usado por 1
- `economia.js` ← usado por 1
- `quarto.js` ← usado por 1

## Arquivos
### `./`
- **catalogo-3d.html** · 829 linhas
- **economia.js** · 288 linhas · funções: hashArroba, criarMoradorEstado, desenharCarteiraCanvas · usado por 1
- **index.html** · 401 linhas
- **main.js** · 532 linhas · funções: toastEco, atualizarHudMorador, atualizarInfoMapa, aplicarTela, aplicarModo, aplicarNivelVisual, aplicarFaccao, entrarPorArroba, aplicarNosAtivos, marcarBotaoAtivo, ligarSwatches, onResize, loop · usa: economia.js, mapa.js, personagens.js, ps1.js, quarto.js, three.module.min.js
- **mapa.js** · 566 linhas · funções: criarMapaMuralha · usa: ps1.js, three.module.min.js · usado por 1
- **personagens.js** · 891 linhas · funções: criarParticulasMagia, criarPersonagem · usa: ps1.js, three.module.min.js · usado por 1
- **ps1.js** · 381 linhas · funções: rnd, criarGrade, fbm, texCanvas, pxRGB, px, getTextura, uvCaixa, matPS1, meshPS1, criarPipelinePS1 · usa: three.module.min.js · usado por 5
- **quarto.js** · 202 linhas · funções: criarQuartoDarkFantasy · usa: ps1.js, three.module.min.js · usado por 1
- **server.mjs** · 39 linhas
- **skins3d.js** · 2550 linhas · funções: getPaleta, criarSombra, criarChapeuMago, criarElmoGuerreiro, construirCranioPS1, criarControleEquipamento, criarSkinEsqueleto, criarSkinEspectro, criarSkinCavaleiroAbissal, criarSkinTemplarioSolaris, criarSkin, criarPet, criarArma · usa: ps1.js, three.module.min.js

### `site/`
- **app.js** · 1605 linhas · funções: limparArroba, hashArroba, formatarBRL, iniciarDioramaHero, desenharRetratoMorador, desenharSpriteItem, calcularProximoDomingo20hBRT, iniciarContagemRegressiva, atualizarPlacarDOM, iniciarPlacarAoVivo, atualizarCarteira, exportarCarteiraPNG, atualizarBadgeDestinatarioLoja, renderizarLoja … (+10)
- **index.html** · 646 linhas
- **styles.css** · 2056 linhas

### `vendor/`
- **three.core.js** · 0 linhas
- **three.module.min.js** · 0 linhas · usado por 6

