# Grafo: reinos-da-muralha

_Gerado por `CLAUDE CODE/tools/grafo.py` em 2026-12-05. Para atualizar: `python "CLAUDE CODE/tools/grafo.py" <pasta>`. Só a seção MANUAL é escrita à mão._

**O que é:** Reinos da Muralha · Mundo 3D PS1 Dark Fantasy  _(de README.md)_

## Como usar este grafo
1. Leia **Sistemas** (seção manual) para achar a parte certa.
2. Vá em **Arquivos** para ver o tamanho, as funções e quem usa quem.
3. Só então use Grep/Read no arquivo, lendo só o trecho necessário.

<!-- MANUAL -->
## Sistemas (escrito à mão)
_(ainda não descrito: o que cada parte faz e onde mexer para cada tarefa)_
<!-- /MANUAL -->

## Documentos
- `README.md` (55 linhas)
- `site/DESIGN.md` (96 linhas)

## Mapa das pastas (quem usa quem)
```mermaid
graph LR
  P0["."]
  P1["vendor"]
  P0 -->|14| P1
```

## Centros (módulos mais usados)
- `vendor/three.module.min.js` ← usado por 14
- `ps1.js` ← usado por 11
- `layoutIlha.js` ← usado por 4
- `combateMundo.js` ← usado por 2
- `skins3d.js` ← usado por 2
- `personagens.js` ← usado por 2
- `vfx.js` ← usado por 2
- `dungeon3d.js` ← usado por 2
- `lotes3d.js` ← usado por 1
- `quarto.js` ← usado por 1
- `audio.js` ← usado por 1
- `missoes.js` ← usado por 1
- `net.js` ← usado por 1
- `chat.js` ← usado por 1
- `mapa.js` ← usado por 1

## Arquivos
### `./`
- **audio.js** · 1142 linhas · funções: notaFreq, compilarMelodia, gerarBaixo, gerarArp, expandirBateria, criarGrafoAudio, desbloquearAudio, instalarDesbloqueioAuto, podeTocar, tocarNotaMusica, tocarBateria, agendarPasso, tickSequenciador, iniciarSequenciador … (+9) · usado por 1
- **catalogo-3d.html** · 1277 linhas
- **chat.js** · 257 linhas · funções: formatarHoraAgora, normalizarMsg, criarChat · usado por 1
- **chunksCidade.js** · 1220 linhas · funções: packGrid, escreverMatrizY, escreverCor, mesclarPartesColoridas, criarGeometriaTelhado2Aguas, criarFrontaoGeo, criarBibliotecaGeometrias, criarBibliotecaMateriais, corTelhadoSlot, corOrbitalSlot, criarChunksCidade · usa: layoutIlha.js, ps1.js, three.module.min.js · usado por 1
- **combateMundo.js** · 1180 linhas · funções: NOOP_RAYCAST, criarHitbox, criarBossVoador, criarColiseuPvP, criarFabricaMobs, criarMobDungeon, criarSistemaCombateMundo · usa: layoutIlha.js, ps1.js, three.module.min.js · usado por 2
- **dungeon3d.js** · 550 linhas · funções: criarMateriais, criarCaveira, criarTocha, criarBraseiro, animarFogo, criarPedregulho, geradorAleatorio, criarEntradaDungeon, criarArenaDungeon · usa: ps1.js, three.module.min.js · usado por 2
- **economia.js** · 938 linhas · funções: metaObraPorNivel, DEMANDA_PADRAO, setDemandaCidade, getDemandaCidade, getMultiplicadorEmprego, getDestaqueDemanda, getObrasLocal, setObrasLocal, energiaMaxPorNivel, normalizarLoteLocal, normalizarBairro, hashArroba, criarMoradorEstado, desenharCarteiraCanvas … (+3) · usado por 1
- **expansao.js** · 960 linhas · funções: distAng, fatorBaiaIlha, raioIlhaBase, calcFatorExpansao, fatorParaPop, expandirPontoIlha, estaNoPlatoExpandido, minFatorParaPonto, mesclarGeometrias, criarGeoTelhado2Aguas, hashDet, pontoBloqueadoPorMarco, criarSistemaExpansao · usa: ps1.js, three.module.min.js
- **index.html** · 1716 linhas
- **infraestrutura.js** · 1519 linhas · funções: calcularNivelPorPop, criarMat, criarTelhado2Aguas, criarMastroBandeira, criarPaletaMateriais, construirPrefeituraEvolucao, criarNavio, construirPortoEFrota, construirEscolaCentroTreino, criarMoinho, criarCeleiro, construirFazendasProducao, criarBarraquinha, construirComercioMercado … (+3) · usa: ps1.js, three.module.min.js · usado por 1
- **layoutIlha.js** · 793 linhas · funções: hashDet, ehGapAvenida, blockStart, minAbsXLeque, estaDentroLeque, foraDaReservaLocal, ehPracaBairro, lxBloqueiaCentro, coletarCandidatos, construirRuas, construirArvoresMargem, criarSpatialGridLocal, gerarLayoutArquipelago, obterLayoutArquipelago … (+3) · usado por 4
- **lotes3d.js** · 246 linhas · funções: chaveGeometria, chaveMaterial, podeAgrupar, criarLotes3D · usa: three.module.min.js · usado por 1
- **main.js** · 5536 linhas · funções: tremer, paraTela, ondaEm, eventoVisual, aplicarModoTela, vfxAtual, avatarAtivo, posEfeito, acaoAvatar, setSeguirBoneco, sincronizarBotoesDemoFase, sincronizarBonecoMapa, atualizarBotaoSom, sincronizarMusicaContexto … (+114) · usa: audio.js, chat.js, combateMundo.js, dungeon3d.js, economia.js, layoutIlha.js, lotes3d.js, mapa.js, missoes.js, net.js, personagens.js, ps1.js, quarto.js, skins3d.js, three.module.min.js, vfx.js, vfx3d.js
- **mapa.js** · 2906 linhas · funções: criarTelhadoDuasAguas, pushTri, criarMapaMuralha · usa: chunksCidade.js, combateMundo.js, dungeon3d.js, infraestrutura.js, layoutIlha.js, personagens.js, ps1.js, skins3d.js, three.module.min.js · usado por 1
- **missoes.js** · 161 linhas · funções: dataHojeLocal, criarEstadoVazio, criarMissoesDiarias · usado por 1
- **net.js** · 528 linhas · funções: normalizarUrlWS, resolverUrlWS, empacotarJogador, criarClienteRede · usado por 1
- **personagens.js** · 1472 linhas · funções: criarTexturaOlhoAnime, criarMaterialOlhoAnime, criarParticulasMagia, criarMecha, criarPersonagem · usa: ps1.js, three.module.min.js · usado por 2
- **ps1.js** · 798 linhas · funções: rnd, criarGrade, fbm, texCanvas, pxRGB, px, getTextura, uvCaixa, matPS1, meshPS1, criarPipelinePS1 · usa: three.module.min.js · usado por 11
- **quarto.js** · 840 linhas · funções: criarQuartoDarkFantasy, criarEscritorioPrefeito · usa: ps1.js, three.module.min.js · usado por 1
- **server.mjs** · 1023 linhas · funções: normalizarArroba, hashFaccaoPadrao, formatarHoraAgora, sanitizarPos, sanitizarAvatar, normalizarMorador, normalizarChatMsg, normalizarSubBoss, normalizarBoss, recalcularDemandaFaccao, normalizarDemanda, normalizarObras, normalizarPlacar, normalizarGuerra … (+12) · usa: ws-nativo.mjs
- **skins3d.js** · 4735 linhas · funções: getPaleta, criarSombra, criarChapeuMago, criarElmoGuerreiro, construirCranioPS1, criarControleEquipamento, criarSkinEsqueleto, criarSkinEspectro, criarSkinCavaleiroAbissal, criarSkinTemplarioSolaris, criarTexOlhoPrefeito, criarMatOlhoPrefeito, criarPrefeito, sortearSemRepetir … (+5) · usa: ps1.js, three.module.min.js · usado por 2
- **vfx.js** · 422 linhas · funções: criarCamada, aleat, criarVFX · usa: three.module.min.js · usado por 2
- **vfx3d.js** · 922 linhas · funções: corDe, matAditivo, criarVFX3D · usa: ps1.js, three.module.min.js, vfx.js · usado por 1
- **ws-nativo.mjs** · 308 linhas · funções: codificarFrame, criarServidorWS · usado por 1

### `site/`
- **app.js** · 1605 linhas · funções: limparArroba, hashArroba, formatarBRL, iniciarDioramaHero, desenharRetratoMorador, desenharSpriteItem, calcularProximoDomingo20hBRT, iniciarContagemRegressiva, atualizarPlacarDOM, iniciarPlacarAoVivo, atualizarCarteira, exportarCarteiraPNG, atualizarBadgeDestinatarioLoja, renderizarLoja … (+10)
- **index.html** · 646 linhas
- **styles.css** · 2056 linhas

### `vendor/`
- **three.core.js** · 0 linhas
- **three.module.min.js** · 0 linhas · usado por 14

