"""Anmol Mobile logo generator — geometric stroke letters, no font dependency.

  python3 brand/logo.py      → store/public/brand/*.svg

Every letter is built from strokes on a cap-height grid and clipped to the cap band,
so terminals are flat and diagonals meet in crisp points. Tweak the numbers below, re-run.
"""
import math
from pathlib import Path

BURGUNDY, CHARCOAL, GOLD, WHITE, OFFWHITE = "#6D1028", "#242329", "#C5A46D", "#FFFFFF", "#FAF8F6"
OUT = Path(__file__).resolve().parent.parent / "store" / "public" / "brand"


def f(n):  # compact number formatting
    return f"{n:.2f}".rstrip("0").rstrip(".")


# ---- glyphs: each returns (svg path data, advance width); drawn in a box 0..h tall, stroke w ----
def glyph(ch, h, w):
    s = w / 2
    if ch == "A":
        W = h * 1.0
        foot = -w * 0.2                      # leg centre at the baseline (sidebearing absorbs the stroke)
        # place the apex so the legs' inner edges meet w*0.55 below the cap line → solid, flat-topped apex
        ay = 0.0
        for _ in range(20):
            theta = math.atan((W / 2 - foot) / (h - ay))
            ay = w * 0.55 - (w / 2) / math.sin(theta)
        bar = h * 0.68
        def leg_x(y):                        # centre-line x of the left leg at height y
            return foot + (W / 2 - foot) * (h - y) / (h - ay)
        xl, xr = leg_x(bar), W - leg_x(bar)
        return f"M{f(foot)},{f(h + w)} L{f(W/2)},{f(ay)} L{f(W - foot)},{f(h + w)} M{f(xl)},{f(bar)} H{f(xr)}", W
    if ch == "N":
        W = h * 0.86
        return f"M{f(s)},{f(h + w)} V{f(-w)} L{f(W - s)},{f(h + w)} V{f(-w)}", W
    if ch == "M":
        W = h * 1.08
        return f"M{f(s)},{f(h + w)} V{f(-w)} L{f(W/2)},{f(h*0.78)} L{f(W - s)},{f(-w)} V{f(h + w)}", W
    if ch == "L":
        W = h * 0.66
        return f"M{f(s)},{f(-w)} V{f(h - s)} H{f(W)}", W
    if ch == "I":
        return f"M{f(s)},{f(-w)} V{f(h + w)}", w
    if ch == "E":
        W = h * 0.62
        return f"M{f(s)},{f(-w)} V{f(h - s)} M0,{f(s)} H{f(W)} M0,{f(h/2)} H{f(W*0.9)} M0,{f(h - s)} H{f(W)}", W
    if ch == "T":
        W = h * 0.72
        return f"M0,{f(s)} H{f(W)} M{f(W/2)},{f(s)} V{f(h + w)}", W
    if ch == "Y":
        W = h * 0.86
        return f"M{f(-w*0.15)},{f(-w)} L{f(W/2)},{f(h*0.52)} L{f(W + w*0.15)},{f(-w)} M{f(W/2)},{f(h*0.5)} V{f(h + w)}", W
    if ch == "B":
        r1 = (h / 2 - s) / 2 + s / 2          # upper bowl
        r2 = (h / 2) / 2 + s / 4              # lower bowl, a touch wider
        a1, a2 = h * 0.30, h * 0.30
        top, mid, bot = s, h * 0.48, h - s
        r1 = (mid - top) / 2
        r2 = (bot - mid) / 2
        d = (f"M{f(s)},{f(-w)} V{f(h + w)} "
             f"M0,{f(top)} H{f(a1)} A{f(r1)},{f(r1)} 0 0 1 {f(a1)},{f(mid)} H0 "
             f"M0,{f(mid)} H{f(a2)} A{f(r2)},{f(r2)} 0 0 1 {f(a2)},{f(bot)} H0")
        return d, a2 + r2 + s
    if ch == "D":
        R = (h - w) / 2
        x = h * 0.18
        return f"M{f(s)},{f(-w)} V{f(h + w)} M0,{f(s)} H{f(x)} A{f(R)},{f(R)} 0 0 1 {f(x)},{f(h - s)} H0", x + R + s
    if ch == "O":
        r = (h - w) / 2
        c = h / 2
        return f"M{f(c - r)},{f(c)} A{f(r)},{f(r)} 0 1 0 {f(c + r)},{f(c)} A{f(r)},{f(r)} 0 1 0 {f(c - r)},{f(c)}", h
    if ch == "C":
        r = (h - w) / 2
        c = h / 2
        a = math.radians(48)
        x1, y1 = c + r * math.cos(a), c - r * math.sin(a)
        x2, y2 = c + r * math.cos(a), c + r * math.sin(a)
        return f"M{f(x1)},{f(y1)} A{f(r)},{f(r)} 0 1 0 {f(x2)},{f(y2)}", c + r * math.cos(a) + s * 0.6
    if ch == "S":
        r = (h - w) / 4
        rx = r * 1.18                        # slightly wide bowls read better at small sizes
        cx = rx + s
        y1, y2 = s + r, h - s - r
        a = math.radians(30)
        sx, sy = cx + rx * math.cos(a), y1 - r * math.sin(a)
        ex, ey = cx - rx * math.cos(a), y2 + r * math.sin(a)
        return (f"M{f(sx)},{f(sy)} A{f(rx)},{f(r)} 0 1 0 {f(cx)},{f(h/2)} "
                f"A{f(rx)},{f(r)} 0 1 1 {f(ex)},{f(ey)}"), cx + rx + s
    if ch == " ":
        return "", h * 0.55
    raise ValueError(ch)


def word(text, h, w, track, kern=None):
    """Lay out a word; returns (list of (path, x), total width). kern: {"AN": -10, ...} extra space."""
    kern = kern or {}
    x, parts = 0.0, []
    for i, ch in enumerate(text):
        d, adv = glyph(ch, h, w)
        if d:
            parts.append((d, x))
        x += adv
        if i < len(text) - 1:
            x += track + kern.get(text[i:i + 2], 0)
    return parts, x


def stroke_group(parts, x0, y0, h, color, w, clip_id):
    paths = "".join(f'<path transform="translate({f(x0 + x)} {f(y0)})" d="{d}"/>' for d, x in parts)
    return (f'<clipPath id="{clip_id}"><rect x="-10000" y="{f(y0)}" width="20000" height="{f(h)}"/></clipPath>'
            f'<g clip-path="url(#{clip_id})" fill="none" stroke="{color}" stroke-width="{f(w)}" '
            f'stroke-linejoin="miter" stroke-miterlimit="20">{paths}</g>')


def power_o(cx, cy, d, w, ring, bar):
    """The O as a power symbol: ring opened at the top, a slimmer gold bar dropping into it."""
    r = (d - w) / 2
    b = w * 0.62                                  # bar thinner than the ring → reads as a detail, not a letter
    gap = b / 2 + w * 0.42 + w / 2                # half-opening at the ring's centre line
    a = math.asin(gap / r)
    x1, y1 = cx - r * math.sin(a), cy - r * math.cos(a)
    x2, y2 = cx + r * math.sin(a), cy - r * math.cos(a)
    top = cy - d / 2                              # bar starts on the cap line (incl. overshoot)
    return (f'<path d="M{f(x2)},{f(y2)} A{f(r)},{f(r)} 0 1 1 {f(x1)},{f(y1)}" class="ring" pathLength="1" fill="none" stroke="{ring}" stroke-width="{f(w)}"/>'
            f'<path d="M{f(cx)},{f(top)} V{f(cy + r * 0.08)}" class="bar" stroke="{bar}" stroke-width="{f(b)}" stroke-linecap="butt"/>')


def logo(colors, uid, tagline=True):
    anmol_c, mobile_c, tag_c, gold = colors
    H, W1 = 200, 41                   # ANMOL cap height / stroke
    h2, w2 = 54, 8.5                  # MOBILE
    h3, w3 = 19, 2.9                  # STAY CONNECTED
    o = H * 1.03                      # O overshoot so the round letter looks as tall as the flat ones

    # ANMOL = "ANM" + power O + "L"; spacing tuned optically (diagonals need less room)
    left, wl = word("ANM", H, W1, 40, {"AN": -6})
    gap = 36
    lw = glyph("L", H, W1)[1]
    total1 = wl + gap + o + gap + lw
    cx = 0.0                          # everything centres on x = 0
    ovh = 12                          # A's diagonal overhangs its box; shift so the visible word is centred
    x0 = cx - total1 / 2 + ovh / 2
    y1 = 0.0

    mob, wm = word("MOBILE", h2, w2, h2 * 0.62)
    y2 = y1 + H + 62
    tag, wt = word("STAY CONNECTED", h3, w3, h3 * 0.78)
    y3 = y2 + h2 + 44

    rule_gap, rule_len = h2 * 0.9, total1 / 2 - wm / 2 - h2 * 0.9
    ry = y2 + h2 / 2
    rules = (f'<path d="M{f(cx - wm/2 - rule_gap - rule_len)},{f(ry)} H{f(cx - wm/2 - rule_gap)} '
             f'M{f(cx + wm/2 + rule_gap)},{f(ry)} H{f(cx + wm/2 + rule_gap + rule_len)}" stroke="{mobile_c}" stroke-width="3"/>')

    body = (stroke_group(left, x0, y1, H, anmol_c, W1, f"{uid}a")
            + power_o(x0 + wl + gap + o / 2, y1 + H / 2, o, W1, anmol_c, gold)
            + stroke_group([(glyph("L", H, W1)[0], 0)], x0 + wl + gap + o + gap, y1, H, anmol_c, W1, f"{uid}l")
            + stroke_group(mob, cx - wm / 2, y2, h2, mobile_c, w2, f"{uid}m")
            + rules
            + (stroke_group(tag, cx - wt / 2, y3, h3, tag_c, w3, f"{uid}t") if tagline else ""))
    pad = 24
    vx, vy = cx - total1 / 2 - pad, y1 - (o - H) / 2 - pad
    vw, vh = total1 + 2 * pad, ((y3 + h3) if tagline else (y2 + h2)) - vy + pad
    return body, (vx, vy, vw, vh)


# "power on": the ring draws itself, then the gold bar drops in. Runs once; off for reduced motion.
POWER_ON = ("<style>.ring{stroke-dasharray:1;animation:draw 900ms cubic-bezier(.22,1,.36,1) both}"
            ".bar{animation:drop 500ms 650ms cubic-bezier(.34,1.56,.64,1) both}"
            "@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}"
            "@keyframes drop{from{transform:translateY(-60px);opacity:0}}"
            "@media (prefers-reduced-motion:reduce){.ring,.bar{animation:none}}</style>")


def svg(body, vb, title, bg=None, animate=False):
    vx, vy, vw, vh = vb
    body = (POWER_ON if animate else "") + body
    rect = f'<rect x="{f(vx)}" y="{f(vy)}" width="{f(vw)}" height="{f(vh)}" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{f(vx)} {f(vy)} {f(vw)} {f(vh)}" '
            f'width="{f(vw)}" height="{f(vh)}" role="img" aria-label="{title}"><title>{title}</title>{rect}{body}</svg>\n')


def monogram(size=64):
    """Favicon: the power-O on a burgundy rounded square — the one shape that still reads at 16px."""
    c = size / 2
    body = (f'<rect width="{size}" height="{size}" rx="{f(size*0.22)}" fill="{BURGUNDY}"/>'
            + power_o(c, c, size * 0.6, size * 0.11, WHITE, GOLD))
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}" role="img" aria-label="Anmol Mobile"><title>Anmol Mobile</title>{body}</svg>\n'


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    body, vb = logo((BURGUNDY, CHARCOAL, BURGUNDY, GOLD), "l")
    (OUT / "anmol-mobile-logo.svg").write_text(svg(body, vb, "Anmol Mobile — Stay Connected"))
    body, vb = logo((OFFWHITE, OFFWHITE, GOLD, GOLD), "d")
    (OUT / "anmol-mobile-logo-dark.svg").write_text(svg(body, vb, "Anmol Mobile — Stay Connected"))
    body, vb = logo((BURGUNDY, CHARCOAL, BURGUNDY, GOLD), "h", tagline=False)
    (OUT / "anmol-mobile-wordmark.svg").write_text(svg(body, vb, "Anmol Mobile", animate=True))
    (OUT / "anmol-monogram.svg").write_text(monogram())
    print("wrote", *sorted(p.name for p in OUT.glob("*.svg")))
