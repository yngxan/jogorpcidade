# Grafo: reinos-da-muralha

_Gerado por `CLAUDE CODE/tools/grafo.py` em 2026-12-06. Para atualizar: `python "CLAUDE CODE/tools/grafo.py" <pasta>`. Só a seção MANUAL é escrita à mão._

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
- `video-producao/ffmpeg_base_log.txt` (16 linhas)
- `video-producao/ffmpeg_log.txt` (234 linhas)
- `video-producao/ffmpeg_v2_log.txt` (426 linhas)
- `video-producao/ffmpeg_v2_render_log.txt` (243 linhas)
- `video-producao/ffmpeg_v3_log.txt` (94 linhas)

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
- `layoutIlha.js` ← usado por 3
- `personagens.js` ← usado por 2
- `combateMundo.js` ← usado por 2
- `vfx.js` ← usado por 2
- `dungeon3d.js` ← usado por 2
- `skins3d.js` ← usado por 2
- `chat.js` ← usado por 1
- `lotes3d.js` ← usado por 1
- `mapa.js` ← usado por 1
- `vfx3d.js` ← usado por 1
- `economia.js` ← usado por 1
- `net.js` ← usado por 1
- `missoes.js` ← usado por 1

## Arquivos
### `./`
- **audio.js** · 1142 linhas · funções: notaFreq, compilarMelodia, gerarBaixo, gerarArp, expandirBateria, criarGrafoAudio, desbloquearAudio, instalarDesbloqueioAuto, podeTocar, tocarNotaMusica, tocarBateria, agendarPasso, tickSequenciador, iniciarSequenciador … (+9) · usado por 1
- **catalogo-3d.html** · 1277 linhas
- **chat.js** · 257 linhas · funções: formatarHoraAgora, normalizarMsg, criarChat · usado por 1
- **chunksCidade.js** · 1220 linhas · funções: packGrid, escreverMatrizY, escreverCor, mesclarPartesColoridas, criarGeometriaTelhado2Aguas, criarFrontaoGeo, criarBibliotecaGeometrias, criarBibliotecaMateriais, corTelhadoSlot, corOrbitalSlot, criarChunksCidade · usa: layoutIlha.js, ps1.js, three.module.min.js · usado por 1
- **combateMundo.js** · 1180 linhas · funções: NOOP_RAYCAST, criarHitbox, criarBossVoador, criarColiseuPvP, criarFabricaMobs, criarMobDungeon, criarSistemaCombateMundo · usa: ps1.js, three.module.min.js · usado por 2
- **dungeon3d.js** · 550 linhas · funções: criarMateriais, criarCaveira, criarTocha, criarBraseiro, animarFogo, criarPedregulho, geradorAleatorio, criarEntradaDungeon, criarArenaDungeon · usa: ps1.js, three.module.min.js · usado por 2
- **economia.js** · 938 linhas · funções: metaObraPorNivel, DEMANDA_PADRAO, setDemandaCidade, getDemandaCidade, getMultiplicadorEmprego, getDestaqueDemanda, getObrasLocal, setObrasLocal, energiaMaxPorNivel, normalizarLoteLocal, normalizarBairro, hashArroba, criarMoradorEstado, desenharCarteiraCanvas … (+3) · usado por 1
- **expansao.js** · 960 linhas · funções: distAng, fatorBaiaIlha, raioIlhaBase, calcFatorExpansao, fatorParaPop, expandirPontoIlha, estaNoPlatoExpandido, minFatorParaPonto, mesclarGeometrias, criarGeoTelhado2Aguas, hashDet, pontoBloqueadoPorMarco, criarSistemaExpansao · usa: ps1.js, three.module.min.js
- **index.html** · 1716 linhas
- **infraestrutura.js** · 1516 linhas · funções: calcularNivelPorPop, criarMat, criarTelhado2Aguas, criarMastroBandeira, criarPaletaMateriais, construirPrefeituraEvolucao, criarNavio, construirPortoEFrota, construirEscolaCentroTreino, criarMoinho, criarCeleiro, construirFazendasProducao, criarBarraquinha, construirComercioMercado … (+3) · usa: ps1.js, three.module.min.js · usado por 1
- **layoutIlha.js** · 810 linhas · funções: hashDet, ehGapAvenida, blockStart, minAbsXLeque, estaDentroLeque, foraDaReservaLocal, ehPracaBairro, lxBloqueiaCentro, coletarCandidatos, construirRuas, construirArvoresMargem, criarSpatialGridLocal, gerarLayoutArquipelago, obterLayoutArquipelago … (+3) · usado por 3
- **lotes3d.js** · 246 linhas · funções: chaveGeometria, chaveMaterial, podeAgrupar, criarLotes3D · usa: three.module.min.js · usado por 1
- **main.js** · 5782 linhas · funções: tremer, paraTela, ondaEm, eventoVisual, aplicarModoTela, vfxAtual, avatarAtivo, posEfeito, acaoAvatar, setSeguirBoneco, sincronizarBotoesDemoFase, sincronizarBonecoMapa, atualizarBotaoSom, sincronizarMusicaContexto … (+116) · usa: audio.js, chat.js, combateMundo.js, dungeon3d.js, economia.js, layoutIlha.js, lotes3d.js, mapa.js, missoes.js, net.js, personagens.js, ps1.js, quarto.js, skins3d.js, three.module.min.js, vfx.js, vfx3d.js
- **mapa.js** · 2867 linhas · funções: criarTelhadoDuasAguas, pushTri, criarMapaMuralha · usa: chunksCidade.js, combateMundo.js, dungeon3d.js, infraestrutura.js, layoutIlha.js, personagens.js, ps1.js, skins3d.js, three.module.min.js · usado por 1
- **missoes.js** · 161 linhas · funções: dataHojeLocal, criarEstadoVazio, criarMissoesDiarias · usado por 1
- **net.js** · 528 linhas · funções: normalizarUrlWS, resolverUrlWS, empacotarJogador, criarClienteRede · usado por 1
- **personagens.js** · 1472 linhas · funções: criarTexturaOlhoAnime, criarMaterialOlhoAnime, criarParticulasMagia, criarMecha, criarPersonagem · usa: ps1.js, three.module.min.js · usado por 2
- **ps1.js** · 822 linhas · funções: rnd, criarGrade, fbm, texCanvas, pxRGB, px, getTextura, uvCaixa, matPS1, meshPS1, criarPipelinePS1 · usa: three.module.min.js · usado por 11
- **quarto.js** · 840 linhas · funções: criarQuartoDarkFantasy, criarEscritorioPrefeito · usa: ps1.js, three.module.min.js · usado por 1
- **server.mjs** · 1059 linhas · funções: normalizarArroba, hashFaccaoPadrao, formatarHoraAgora, sanitizarPos, sanitizarAvatar, normalizarMorador, normalizarChatMsg, normalizarSubBoss, normalizarBoss, recalcularDemandaFaccao, normalizarDemanda, normalizarObras, normalizarPlacar, normalizarGuerra … (+12) · usa: ws-nativo.mjs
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

### `video-producao/`
- **gerar_audio.py** · 420 linhas · funções: get_duration, read_wav_mono, write_wav_mono_int, write_wav_mono, trim_dead_pauses, generate_tts, midi_to_freq, pulse_wave, tri_wave, generate_chiptune_wav, generate_sfx_war_impact, generate_sfx_pop, generate_sfx_fanfare, mix_audio … (+1)
- **gerar_audio_v3.py** · 601 linhas · funções: normalize_token, get_duration, read_wav_mono, write_wav_mono_int, write_wav_mono, trim_excessive_silence, extract_anchors, generate_tts, midi_to_freq, pulse_wave, tri_wave, generate_chiptune_wav, generate_sfx_war_impact, generate_sfx_pop … (+6)
- **gravar-cenas.mjs** · 382 linhas · funções: sleep, wheelCanvas, dragSuave, setCortina, clickId, resetarCentroZero, detectarIntervalosPretos, main
- **gravar-v2.mjs** · 500 linhas · funções: sleep, prepararPastas, rodarFfmpeg, inspecionarVideo, checarServidor, garantirServidor, setCortina, animarCam, detectarIntervalosPretos, main
- **gravar-v3.mjs** · 677 linhas · funções: sleep, prepararPastas, rodarFfmpeg, inspecionarVideo, checarServidor, garantirServidor, esperarFrames, setCortina, animarCam, aplicarCustomMantendoCam, encontrarMelhorSegmento, gravarTake, main
- **montar-v2.py** · 678 linhas · funções: load_font, ease_out_back, ease_out_cubic, build_karaoke_blocks, draw_text_stroke_center, draw_hud, draw_crown, draw_scene_overlay, draw_karaoke, load_scene_frames, apply_camera_fx, main
- **montar-video.py** · 695 linhas · funções: load_font, ease_out_back, ease_out_cubic, ease_in_out, build_karaoke_blocks, draw_text_stroke_center, draw_hud, draw_callout, draw_cursor, draw_crown, draw_scene_overlay, draw_karaoke, load_scene_frames, main

