---
project: Reinos da Muralha — Site Oficial
aesthetic: Grimório Dark Fantasy / Manual Oficial PS1 Clássico
reference_system: Editorial archival print + RPG war-ledger (inspired by Vagrant Story / Diablo II manual typography & tactile brass frames)
mode: dark-obsidian
viewport: mobile-first (390px, 768px, 1440px)
tokens:
  colors:
    ground: "#0D0B11"
    surface_deep: "#08060B"
    surface: "#15121B"
    surface_raised: "#1D1825"
    surface_vellum: "#241E2D"
    ink: "#EFE6D2"
    ink_muted: "#B4A894"
    ink_dim: "#827768"
    gold: "#D8B05C"
    gold_bright: "#F2D48A"
    brass: "#7B6134"
    brass_dark: "#473822"
    solaris: "#C93B3B"
    solaris_deep: "#5A181F"
    solaris_glow: "#F07A5B"
    umbra: "#42C6B7"
    umbra_deep: "#1E2654"
    umbra_glow: "#7CECE0"
    border_stone: "#312A3E"
  typography:
    display: "'Cinzel', Georgia, serif"
    body: "'Crimson Pro', Georgia, serif"
    mono: "'IBM Plex Mono', 'Courier New', monospace"
  radius:
    frame: "2px"
    control: "2px"
    seal: "0px"
  spacing:
    container_max: "1240px"
    gutter_mobile: "18px"
    gutter_desktop: "36px"
    section_gap_mobile: "72px"
    section_gap_desktop: "120px"
---

# DESIGN.md — Reinos da Muralha

## 1. Direção de Arte ("O Códice da Muralha")
O site oficial do **Reinos da Muralha** não imita uma landing page de SaaS. Ele é tratado como um **Grimório de Guerra / Manual Impresso de RPG de PS1** — a crônica oficial da Muralha que divide as cidades rivais **Solaris** (Oeste) e **Umbra** (Leste) em torno da **Prefeitura Central**.

### Ideia Central
> Nesta página, o **Registro Oficial do Censo da Muralha e a Carteira de Morador** são o artefato físico que organiza toda a experiência — do placar de território no topo até o pergaminho de Pix na Loja.

### Regras de Contraste & Anti-Clichê
- **Zero estética genérica de IA:** sem gradientes roxos/neon SaaS, sem vidro embaçado (`backdrop-filter`) flutuando em pílulas, sem emojis no texto, sem cards idênticos com ícones soltos.
- **Superfícies táteis:** pedra obsidiana (`#0D0B11` / `#15121B`) com textura sutil de granulação mineral e molduras duplas de latão envelhecido (`#7B6134`) com rebites de canto em CSS puro.
- **Ilustrações autorais em Pixel-Art PS1 (Canvas):** cada item da Loja e o retrato do morador na Carteira são renderizados em Canvas pixelado nítido (`image-rendering: pixelated`), mantendo coerência direta com o mundo 3D WebGL em `../index.html`.
- **Contraste rigoroso (WCAG AA+):** texto corrido sempre em pergaminho claro (`#EFE6D2`, 18px) sobre obsidiana escura (`#0D0B11`, contraste > 13:1); metadados em `#B4A894` (> 7:1).

## 2. Sistema de Cores & Papéis
| Papel | Hex | Uso |
| :--- | :--- | :--- |
| Obsidiana Base | `#0D0B11` | Fundo principal da página |
| Pedra Elevada | `#15121B` / `#1D1825` | Placas do Censo, vitrine da Loja, painéis do FAQ |
| Pergaminho (Tinta) | `#EFE6D2` | Títulos, corpo de texto, valores principais |
| Estanho (Secundário) | `#B4A894` | Descrições, subtítulos, notas de rodapé |
| Ouro Antigo | `#D8B05C` | CTA principal, selos da Prefeitura, destaque VIP e Estátua |
| Latão Forjado | `#7B6134` | Molduras duplas, divisórias ornamentadas, contornos de foco |
| Solaris (Clã Oeste) | `#C93B3B` / `#5A181F` | Placar Solaris, brasão carmesim, carteira Solaris |
| Umbra (Clã Leste) | `#42C6B7` / `#1E2654` | Placar Umbra, brasão arcano, carteira Umbra |

## 3. Tipografia
- **Display (`Cinzel`, 600–800):** títulos monumentais, cabeçalhos de seção, nome das cidades. Tracking apertado nos títulos grandes (`-0.01em`), linha limpa (1.02–1.12), sempre em até 2 linhas.
- **Editorial (`Crimson Pro`, 400–600):** leitura confortável de manual de jogo (18px–20px, entrelinha 1.55), ótimo rendimento em descrições de itens, passos e FAQ.
- **Tabular Retro (`IBM Plex Mono`, 500–700):** usado estritamente em dados do Censo, número do morador (`Nº 048.192`), relógio regressivo da Guerra, preços em R$ e código Pix de demonstração (`font-variant-numeric: tabular-nums`).

## 4. Arquitetura de Seções & Ritmo
1. **Barra de Navegação Fixa:** brasão + 5 links (`Censo/@`, `Como Funciona`, `Loja`, `Parcerias`, `FAQ`) + botão carrinho + CTA principal `Entrar no Mundo 3D` (`../index.html`).
2. **Hero — Fronteira da Muralha:**
   - Título direto em 2 linhas + frase de apoio clara + busca imediata pelo `@` ("Achar minha casa / Carteira").
   - Placa lateral de guerra: **Placar ao Vivo Solaris vs Umbra** (barra de domínio territorial + moradores ativos + atual detentor da Prefeitura) + **Contagem Regressiva real** para a Guerra de Domingo (20h BRT).
3. **Carteira Oficial de Morador (Interativa + PNG pros Stories):**
   - Algoritmo determinístico FNV-1a idêntico ao `../economia.js` (mesmo `@` gera o mesmo `Nº` e o mesmo Clã do Mundo 3D).
   - Retrato pixelado PS1 gerado em Canvas conforme clã, classe e hash do `@` + Bairro/Lote + botão **Baixar PNG (Stories)** e **Abrir no Mundo 3D**.
4. **Como Funciona (Tríptico do Códice):**
   - 3 capítulos assimétricos em ordem cronológica (I. Segue no Insta -> II. Ganha Terreno e Boneco -> III. Treina, Trabalha e Luta na Guerra) + Faixa do Ciclo Diário da Muralha.
5. **Loja da Muralha (Mercado do Censo):**
   - Seletor de `@` destinatário (próprio ou presente) + abas de categoria (`Todos`, `Skins`, `Capas`, `Auras`, `Pets`, `Clã & Status`).
   - Cards com arte pixel-art PS1 renderizada em Canvas, raridade, descrição, preço tabular e botão de adicionar ao cesto.
   - Destaque editorial especial para **VIP Mensal (R$ 9,90/mês)** e **Estátua na Praça (Edição Limitada · 30 un. · R$ 19,90)**.
   - Gaveta de Carrinho + Modal de **Pix Simulado (Prévia)** com QR procedural, Copia-e-Cola demonstrativo e recibo da Prefeitura sem cobrança real.
6. **Anuncie na Muralha (Parcerias B2B):**
   - 3 formatos (Boss Patrocinado, Torre/Loja no Mapa 3D, Reel Oficial) + montador de proposta rápida por e-mail/cópia.
7. **FAQ da Prefeitura:**
   - Accordion nativo acessível (`<details>`), sem ruído visual.
8. **Rodapé Monumental:**
   - Assinatura larga `REINOS DA MURALHA`, links rápidos e botão de entrada no Mundo 3D.
