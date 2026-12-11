"""Generate crisp PNG and multi-resolution ICO icons from build/icon.svg or PIL drawing."""
import os
from PIL import Image, ImageDraw, ImageFont

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "build")
os.makedirs(OUT_DIR, exist_ok=True)

SIZE = 512
img = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
draw = ImageDraw.Draw(img)

# Rounded background squircle
def draw_rounded_rect(d, xy, radius, fill, outline=None, width=1):
    d.rounded_rectangle(xy, radius=radius, fill=fill, outline=outline, width=width)

# Background gradient simulation
draw_rounded_rect(draw, (24, 24, 488, 488), 104, fill=(15, 23, 42, 255), outline=(99, 102, 241, 255), width=12)
draw_rounded_rect(draw, (38, 38, 474, 474), 92, fill=(22, 25, 62, 255))

# Subtle grid
for pos in [160, 256, 352]:
    draw.line([(88, pos), (424, pos)], fill=(51, 65, 85, 90), width=2)
    draw.line([(pos, 88), (pos, 424)], fill=(51, 65, 85, 90), width=2)

# Rising analytics bars
draw_rounded_rect(draw, (112, 292, 162, 392), 12, fill=(14, 165, 233, 240))
draw_rounded_rect(draw, (182, 230, 232, 392), 12, fill=(99, 102, 241, 245))
draw_rounded_rect(draw, (252, 162, 302, 392), 12, fill=(168, 85, 247, 250))

# Trend line
pts = [(104, 268), (196, 196), (268, 236), (396, 116)]
draw.line(pts, fill=(34, 211, 238, 255), width=16, joint="curve")
for px, py in pts[1:-1]:
    draw.ellipse((px - 10, py - 10, px + 10, py + 10), fill=(248, 250, 252, 255))
# Peak node
draw.ellipse((396 - 18, 116 - 18, 396 + 18, 116 + 18), fill=(34, 211, 238, 255))
draw.ellipse((396 - 10, 116 - 10, 396 + 10, 116 + 10), fill=(248, 250, 252, 255))

# VC Monogram badge
draw_rounded_rect(draw, (316, 292, 432, 392), 22, fill=(15, 23, 42, 255), outline=(6, 182, 212, 255), width=6)
try:
    font = ImageFont.truetype("segoeuib.ttf", 52)
except Exception:
    font = ImageFont.load_default()
draw.text((374, 342), "VC", fill=(248, 250, 252, 255), font=font, anchor="mm")

png_path = os.path.join(OUT_DIR, "icon.png")
ico_path = os.path.join(OUT_DIR, "icon.ico")
img.save(png_path, "PNG")
img.save(ico_path, format="ICO", sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)])
print(f"Generated {png_path} and {ico_path}")
