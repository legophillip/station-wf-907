"""Draw the pixel-art app icon (stdlib only)."""
import struct, zlib
from pathlib import Path
ART = [
 "................",
 "................",
 ".......cc.......",
 "......cwwc......",
 "......cwwc......",
 ".....cwbbwc.....",
 ".....cwbbwc.....",
 ".....cwwwwc.....",
 "....ccwwwwcc....",
 "...mcwwwwwwcm...",
 "...mmcwwwwcmm...",
 "...mm.cyyc.mm...",
 ".......yy.......",
 "......y..y......",
 "................",
 "................",
]
COL = {".": (11, 14, 35), "c": (0, 229, 255), "w": (235, 240, 255), "b": (40, 60, 160), "m": (255, 64, 160), "y": (255, 214, 0)}
STARS = {(1, 2), (13, 1), (2, 12), (14, 10), (10, 14), (3, 6)}
def png(size, path):
    px = size // 16
    rows = []
    for y in range(size):
        r = bytearray([0])
        for x in range(size):
            gx, gy = min(x // px, 15), min(y // px, 15)
            ch = ART[gy][gx]
            c = COL[ch] if ch != "." or (gx, gy) not in STARS else (120, 130, 200)
            r += bytes(c)
        rows.append(bytes(r))
    raw = zlib.compress(b"".join(rows), 9)
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    Path(path).write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)) + chunk(b"IDAT", raw) + chunk(b"IEND", b""))
root = Path(__file__).resolve().parent.parent / "app"
png(180, root / "icon-180.png")
png(512, root / "icon-512.png")
print("icons written")
