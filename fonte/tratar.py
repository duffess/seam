"""Trata as fotos do Unsplash para o Seam: preto e branco de contraste duro, grão de filme e, nas peças de kintsugi,
o ouro mantido (só os pixels dourados continuam com cor). Saída em public/img/*.webp.
Uso: python tratar.py (rodar dentro de fonte/)"""
import os
import numpy as np
from PIL import Image, ImageOps, ImageEnhance, ImageFilter

SAI = os.path.join('..', 'public', 'img')
os.makedirs(SAI, exist_ok=True)
rng = np.random.default_rng(3)


def grao(im, forca=14):
    a = np.asarray(im).astype(np.float32)
    ruido = rng.normal(0, forca, a.shape[:2])[..., None]
    return Image.fromarray(np.clip(a + ruido, 0, 255).astype(np.uint8))


def pb(im, contraste=1.35, gama=1.0, brilho=1.0):
    g = ImageOps.autocontrast(ImageOps.grayscale(im), cutoff=0.5)
    g = ImageEnhance.Contrast(g).enhance(contraste)
    g = ImageEnhance.Brightness(g).enhance(brilho)
    if gama != 1.0:
        g = g.point(lambda v: int(255 * ((v / 255) ** gama)))
    return g.convert('RGB')


def mantem_ouro(im, contraste=1.25):
    """P&B na foto toda; onde o pixel é dourado, a cor original volta (com um pouco mais de saturação)."""
    cor = ImageEnhance.Color(im).enhance(1.6)
    hsv = np.asarray(im.convert('HSV')).astype(np.float32)
    h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    m = ((h > 25) & (h < 60) & (s > 0.28) & (v > 0.25)).astype(np.float32)
    mask = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    return Image.composite(cor, pb(im, contraste), mask)


def recorta(im, larg, prop, cx=0.5, cy=0.5):
    """Recorte com a proporção prop (largura/altura), centrado em (cx, cy), e redimensiona para larg."""
    W, H = im.size
    if W / H > prop:
        w, h = int(H * prop), H
    else:
        w, h = W, int(W / prop)
    x = int(min(max(cx * W - w / 2, 0), W - w))
    y = int(min(max(cy * H - h / 2, 0), H - h))
    return im.crop((x, y, x + w, y + h)).resize((larg, int(larg / prop)), Image.LANCZOS)


def salva(im, nome, q=80):
    im.save(os.path.join(SAI, nome + '.webp'), quality=q, method=6)
    print(nome, im.size, os.path.getsize(os.path.join(SAI, nome + '.webp')) // 1024, 'KB')


abre = lambda n: Image.open(n + '.jpg').convert('RGB')

# o busto de kintsugi: o herói da marca (fundo claro, o ouro fica)
salva(grao(mantem_ouro(recorta(abre('busto-kintsugi'), 1400, 3 / 4, 0.5, 0.52)), 9), 'busto')
# a mão de kintsugi
salva(grao(mantem_ouro(recorta(abre('mao-fio'), 1200, 4 / 5, 0.5, 0.5)), 9), 'mao-ouro')
# o olho, em close, para o hero escuro
salva(grao(pb(recorta(abre('olho2'), 1200, 4 / 5, 0.5, 0.45), 1.45, 1.15), 16), 'olho', 72)
# o olho em tela cheia (hero no computador)
salva(grao(pb(recorta(abre('olho2'), 2000, 16 / 9, 0.5, 0.47), 1.45, 1.2), 14), 'olho-tela', 72)
# o olho de frente (seção "ver antes")
salva(grao(pb(recorta(abre('olho'), 1600, 16 / 9, 0.5, 0.5), 1.4, 1.1), 16), 'olho-faixa')
# a cabeça rachada
salva(grao(pb(recorta(abre('cabeca-rachada'), 1200, 4 / 5, 0.55, 0.4), 1.5, 1.2, 0.95), 16), 'cabeca')
# a mão no escuro
salva(grao(pb(recorta(abre('mao-escura'), 1200, 4 / 5, 0.5, 0.45), 1.35, 1.1), 16), 'mao-escura')
# a estátua
salva(grao(pb(recorta(abre('estatua'), 1200, 3 / 4, 0.5, 0.35), 1.35, 1.1), 16), 'estatua')
# o espelho quebrado
salva(grao(pb(recorta(abre('espelho'), 1600, 16 / 9, 0.5, 0.5), 1.4, 1.1), 16), 'espelho')
# a textura de rachaduras: vira um mapa de fendas claras sobre preto (para o fundo, em baixa opacidade)
salva(pb(recorta(abre('craquelado'), 1600, 1, 0.5, 0.5), 1.8, 1.4), 'fendas', 70)
