import { v4 as uuid } from 'uuid';
import express from 'express';
import fs from "fs"
import os from 'os';
import path from 'path';
import ffmpeg from 'fluent-ffmpeg';
import { path as ffmpegPath } from '@ffmpeg-installer/ffmpeg';
import __dirname from "./dirname.js"

const fontsDir = path.join(__dirname, 'fonts');
const fontconfigPath = path.join(os.tmpdir(), 'text-2-image-fonts.conf');
const baseFontconfig = process.env.FONTCONFIG_FILE || '/etc/fonts/fonts.conf';
fs.writeFileSync(
    fontconfigPath,
    `<?xml version="1.0"?>\n<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">\n<fontconfig>\n  <include ignore_missing="yes">${baseFontconfig}</include>\n  <dir>${fontsDir}</dir>\n</fontconfig>\n`
);
process.env.FONTCONFIG_FILE = fontconfigPath;

const { UltimateTextToImage, getCanvasImage } = await import('ultimate-text-to-image');

ffmpeg.setFfmpegPath(ffmpegPath)

const FONTS = [
    { id: 'noto-sans', name: 'Noto Sans (Padrão)', family: 'Noto Sans' },
    { id: 'anton', name: 'Anton', family: 'Anton', file: 'Anton-Regular.ttf' },
    { id: 'bangers', name: 'Bangers', family: 'Bangers', file: 'Bangers-Regular.ttf' },
    { id: 'bungee', name: 'Bungee', family: 'Bungee', file: 'Bungee-Regular.ttf' },
    { id: 'creepster', name: 'Creepster', family: 'Creepster', file: 'Creepster-Regular.ttf' },
    { id: 'indie-flower', name: 'Indie Flower', family: 'Indie Flower', file: 'IndieFlower-Regular.ttf' },
    { id: 'lobster', name: 'Lobster', family: 'Lobster', file: 'Lobster-Regular.ttf' },
    { id: 'monoton', name: 'Monoton', family: 'Monoton', file: 'Monoton-Regular.ttf' },
    { id: 'pacifico', name: 'Pacifico', family: 'Pacifico', file: 'Pacifico-Regular.ttf' },
    { id: 'press-start', name: 'Press Start 2P', family: 'Press Start 2P', file: 'PressStart2P-Regular.ttf' },
    { id: 'righteous', name: 'Righteous', family: 'Righteous', file: 'Righteous-Regular.ttf' },
    { id: 'rubik-bubbles', name: 'Rubik Bubbles', family: 'Rubik Bubbles', file: 'RubikBubbles-Regular.ttf' },
    { id: 'space-mono', name: 'Space Mono', family: 'Space Mono', file: 'SpaceMono-Bold.ttf' },
];

function resolveFont(input) {
    if (!input) return 'Noto Sans';
    const normalized = String(input).trim().toLowerCase();
    const found = FONTS.find(
        (f) => f.id === normalized || f.family.toLowerCase() === normalized
    );
    return found ? found.family : 'Noto Sans';
}

const app = express();
const porta = process.env.PORT || 5000

app.set('json spaces', 4)

let randomName = (ext) => './output/' + uuid().split('-')[0] + (ext ? ext : '');

app.listen(porta, function () {
    console.log("Listening on port ", porta)
    if (porta == 5000) { console.log('rodando localmente em http://localhost:5000') }
});

app.get('/', (req, res) => {

    res.sendFile('index.html', { root: __dirname })
})

app.get('/fonts', (req, res) => {
    res.json(FONTS.map(({ id, name, family, file }) => ({
        id,
        name,
        family,
        url: file ? `/fonts/${file}` : null,
    })));
})

app.use('/fonts', express.static(path.join(__dirname, 'fonts'), { redirect: false }))

function isTruthy(val) {
    return ['1', 'true', 'sim', 'yes'].includes(String(val ?? '').trim().toLowerCase());
}

async function fetchRandomBg() {
    const res = await fetch('https://picsum.photos/500/500', {
        signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
        throw new Error(`picsum status ${res.status}`);
    }
    const buffer = Buffer.from(await res.arrayBuffer());
    return getCanvasImage({ buffer });
}

app.get('/ttp', async (req, res) => {
    try {
        let { cor, texto, fonte, font, fundo, bg, background } = req.query
        const bgImage = isTruthy(fundo ?? bg ?? background) ? await fetchRandomBg() : null;
        let imagem = ttp(texto, cor, undefined, fonte || font, bgImage)
        res.sendFile(imagem, { root: __dirname })
    } catch (err) {
        res.status(502).json({ error: err.message })
    }
})

app.get('/attp', async (req, res) => {
    try {
        let { texto, fonte, font, fundo, bg, background } = req.query
        const bgImage = isTruthy(fundo ?? bg ?? background) ? await fetchRandomBg() : null;
        let imagem = await attp(texto, fonte || font, bgImage)
        res.sendFile(imagem, { root: __dirname })
    } catch (err) {
        res.status(502).json({ error: err.message })
    }
})

export function ttp(text, color = '#ffffff', name = randomName('.png'), font = 'Noto Sans', bgImage = null) {
    const options = {
        width: 500,
        height: 500,
        fontColor: color,
        fontFamily: resolveFont(font),
        fontSize: 300,
        minFontSize: 10,
        lineHeight: 50,
        autoWrapLineHeightMultiplier: 1.2,
        margin: 15,
        // marginBottom: 40,
        align: "center",
        valign: "middle",
    };
    if (bgImage) {
        options.images = [{ canvasImage: bgImage, layer: -1, repeat: 'fit' }];
    }
    new UltimateTextToImage(text, options)
        .render()
        .toFile(name);

    return name
}

async function attp(text, font = 'Noto Sans', bgImage = null) {
    let nome = randomName('')
    let cores = [
        '#ff0000',
        '#ffa600',
        '#ffee00',
        '#2bff00',
        '#00ffea',
        '#3700ff',
        '#ff00ea',
    ]

    const lista = cores.map((cor, index) => {
        return ttp(text, cor, nome + index + '.png', font, bgImage)
    })

    return new Promise(function (resolve, reject) {
        // gerar webp
        ffmpeg()
            .addInput((nome + '%d.png'))
            .addOutputOptions([
                '-vcodec', 'libwebp', '-vf',
                'scale=500:500:force_original_aspect_ratio=decrease,setsar=1, pad=500:500:-1:-1:color=white@0.0, split [a][b]; [a] palettegen=reserve_transparent=on:transparency_color=ffffff [p]; [b][p] paletteuse',
                '-loop', '0', '-preset', 'default'
            ])
            //.outputFPS(15)
            .toFormat('webp')
            .on('end', () => {
                for (let img of lista) {
                    delFile(img)
                }
                resolve(nome + '.webp')
            })
            .on('error', (err) => {
                for (let img of lista) {
                    delFile(img)
                }
                reject(('erro ffmpeg ' + err))
            })
            .save((nome + '.webp'))
    })
}

function delFile(file) {
    try {
        fs.unlinkSync(file)
    } catch (error) {

    }
}