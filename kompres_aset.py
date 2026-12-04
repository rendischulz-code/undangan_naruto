from pathlib import Path
from PIL import Image

src_dir = Path(r"C:\Users\BSSN-76JB\Downloads\NARUTO")
out_dir = Path(r"C:\undangan_opt\optimized")
out_dir.mkdir(parents=True, exist_ok=True)

# 1. Kompres & resize PNG
for p in src_dir.glob("*.png"):
    with Image.open(p) as im:
        max_w = 600 if p.stem in ("pria", "wanita", "segel") else 900
        if im.width > max_w:
            ratio = max_w / im.width
            im = im.resize((max_w, int(im.height * ratio)), Image.Resampling.LANCZOS)

        if "A" in im.getbands() or "transparency" in im.info:
            im.save(out_dir / p.name, optimize=True)
        else:
            # Tanpa transparansi -> simpan jadi .webp biar jauh lebih enteng
            im.convert("RGB").save(out_dir / f"{p.stem}.webp", "WEBP", quality=80, method=6)

# 2. Kompres kurama.gif
gif_path = src_dir / "kurama.gif"
if gif_path.exists():
    with Image.open(gif_path) as im:
        frames = []
        durations = []
        target_w = 320
        total_frames = getattr(im, "n_frames", 1)

        for idx in range(total_frames):
            im.seek(idx)
            if total_frames > 24 and idx % 2 == 1:
                continue
            frame = im.convert("RGBA")
            if frame.width > target_w:
                ratio = target_w / frame.width
                frame = frame.resize((target_w, int(frame.height * ratio)), Image.Resampling.LANCZOS)
            pal = frame.convert("P", palette=Image.Palette.ADAPTIVE, colors=96)
            frames.append(pal)
            dur = im.info.get("duration", 80)
            if total_frames > 24:
                dur *= 2
            durations.append(dur)

        if frames:
            frames[0].save(
                out_dir / "kurama.gif",
                save_all=True,
                append_images=frames[1:],
                duration=durations,
                loop=im.info.get("loop", 0),
                optimize=True,
                disposal=2,
            )

print("Selesai! Cek hasil dan ukurannya di:", out_dir)