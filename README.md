# Text2ImageApi

API em Node.js e Express que transforma texto em figurinhas e imagens 500x500, no formato PNG estático ou WebP animado. A raiz `/` serve uma página web para montar e testar as requisições no navegador.

## Como funciona

A geração de imagem usa a biblioteca `ultimate-text-to-image` sobre `node-canvas`. No boot da aplicação, o servidor cria um arquivo de configuração temporário do `fontconfig` apontando para a pasta `fonts/` e carrega todas as fontes locais automaticamente.

```text
GET /ttp  ──▶ [opcional: fetch picsum.photos] ──▶ UltimateTextToImage ──▶ PNG 500x500

GET /attp ──▶ [opcional: fetch picsum.photos] ──▶ 7 PNGs (1 por cor) ──▶ ffmpeg (libwebp) ──▶ WebP animado 500x500
                                                                              │
                                                                    apaga os 7 PNGs
```

Quando o fundo aleatório está ativo, o servidor baixa uma imagem 500x500 de `https://picsum.photos/500/500` com timeout de 8 segundos e a desenha atrás do texto (`layer: -1`). No modo animado, a mesma imagem de fundo é reutilizada nos 7 frames.

## Rodando localmente

Requisitos: Node.js e `npm`. Os binários do `ffmpeg` já vêm empacotados via `@ffmpeg-installer/ffmpeg`.

```bash
npm install
npm start
```

O servidor sobe na porta definida em `PORT` ou na porta `5000` por padrão (`http://localhost:5000`).

### Com Docker

O `Dockerfile` usa `node:lts`, instala `fonts-noto` e as dependências de compilação do `canvas`, e expõe a aplicação na porta `80`:

```bash
docker build -t text-2-image-api .
docker run -p 8080:80 text-2-image-api
```

## Endpoints da API

### `GET /`

Serve a interface web (`index.html`) com campo de texto, seletor de fonte com preview, seletor de cor para o modo estático e checkbox para fundo aleatório.

### `GET /fonts`

Retorna a lista de fontes disponíveis em JSON. Cada item contém `id`, `name`, `family` e `url` (caminho do `.ttf` em `/fonts/`, ou `null` para a fonte padrão do sistema).

```bash
curl http://localhost:5000/fonts
```

### `GET /ttp`

Gera uma imagem PNG estática (500x500).

| Parâmetro | Obrigatório | Padrão | Descrição |
|---|---|---|---|
| `texto` | Sim | - | Texto renderizado na imagem (envie URL-encoded). |
| `cor` | Não | `#ffffff` | Cor da fonte em hexadecimal, com ou sem `#`. |
| `fonte` (ou `font`) | Não | `noto-sans` | `id` ou nome da `family` da fonte. Valores inválidos usam `Noto Sans`. |
| `fundo` (ou `bg`, `background`) | Não | desativado | Aceita `1`, `true`, `sim` ou `yes` para aplicar uma foto aleatória de fundo. |

Exemplos:

```bash
# Texto branco padrão
curl "http://localhost:5000/ttp?texto=Bom%20dia" -o sticker.png

# Fonte Bangers, texto amarelo e foto aleatória no fundo
curl "http://localhost:5000/ttp?texto=Sextou&cor=%23ffee00&fonte=bangers&fundo=1" -o sticker.png
```

### `GET /attp`

Gera um WebP animado (500x500) piscando o texto em 7 cores fixas (`#ff0000`, `#ffa600`, `#ffee00`, `#2bff00`, `#00ffea`, `#3700ff`, `#ff00ea`).

| Parâmetro | Obrigatório | Padrão | Descrição |
|---|---|---|---|
| `texto` | Sim | - | Texto renderizado na imagem (envie URL-encoded). |
| `fonte` (ou `font`) | Não | `noto-sans` | `id` ou nome da `family` da fonte. Valores inválidos usam `Noto Sans`. |
| `fundo` (ou `bg`, `background`) | Não | desativado | Aceita `1`, `true`, `sim` ou `yes` para aplicar uma foto aleatória atrás dos frames. |

Exemplos:

```bash
# Animado com fonte Creepster
curl "http://localhost:5000/attp?texto=Socorro&fonte=creepster" -o animado.webp

# Animado com fonte Press Start 2P e fundo aleatório
curl "http://localhost:5000/attp?texto=Player%201&fonte=press-start&fundo=1" -o animado.webp
```

## Fontes disponíveis

| `id` | Nome | Arquivo em `fonts/` |
|---|---|---|
| `noto-sans` | Noto Sans (Padrão) | Fonte do sistema (`fonts-noto`) |
| `anton` | Anton | `Anton-Regular.ttf` |
| `bangers` | Bangers | `Bangers-Regular.ttf` |
| `bungee` | Bungee | `Bungee-Regular.ttf` |
| `creepster` | Creepster | `Creepster-Regular.ttf` |
| `indie-flower` | Indie Flower | `IndieFlower-Regular.ttf` |
| `lobster` | Lobster | `Lobster-Regular.ttf` |
| `monoton` | Monoton | `Monoton-Regular.ttf` |
| `pacifico` | Pacifico | `Pacifico-Regular.ttf` |
| `press-start` | Press Start 2P | `PressStart2P-Regular.ttf` |
| `righteous` | Righteous | `Righteous-Regular.ttf` |
| `rubik-bubbles` | Rubik Bubbles | `RubikBubbles-Regular.ttf` |
| `space-mono` | Space Mono | `SpaceMono-Bold.ttf` |

## Observações

- Os arquivos gerados são gravados na pasta `output/` antes de serem enviados na resposta. No `/attp`, os 7 PNGs intermediários são removidos após a conversão para WebP.
- Se `https://picsum.photos/500/500` falhar ou exceder o timeout de 8 segundos durante uma requisição com `fundo=1`, a API responde com status `502` e um JSON `{ "error": "..." }`.
