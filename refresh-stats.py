#!/usr/bin/env python3
"""Refresh stats.json + embedded FALLBACK for the Rimuru Assistant site.

Pulls aggregate-only stats from the production bot.db on serv00 via SSH
(read-only queries), rewrites stats.json next to this script, and patches
the FALLBACK literal inside index.html so the no-fetch fallback stays
fresh too. Prints one summary line; exits non-zero on any failure.
"""
import datetime
import json
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SITE = HERE / "public" / "bot"
SSH = [
    "ssh", "-o", "BatchMode=yes", "-i", "/home/hatch/.ssh/id_ed25519",
    "-p", "443", "-o", "ProxyCommand=nc -X connect -x 198.19.0.1:3128 %h %p",
    "DimassAjaa@S3.serv00.com",
]
SQLITE = "/usr/local/bin/sqlite3"
DB = "~/rimuru-go/data/bot.db"

LABELS = {
    "tiktok": "Unduh TikTok",
    "sticker": "Pembuat Stiker",
    "tebakbendera": "Tebak Bendera",
    "brat": "Stiker Brat",
    "play": "Putar Lagu",
    "igdl": "Unduh Instagram",
    "ytmp4": "Unduh YouTube",
    "ytmp3": "YouTube MP3",
    "fbdl": "Unduh Facebook",
    "pinsearch": "Cari Pinterest",
    "pindl": "Unduh Pinterest",
    "cuaca": "Cuaca",
    "lirik": "Lirik Lagu",
    "stickerly": "Stiker Pack",
    "smeme": "Stiker Meme",
    "toimg": "Stiker ke Gambar",
    "quotes": "Quotes",
    "tebakgambar": "Tebak Gambar",
    "family100": "Family 100",
    "caklontong": "Cak Lontong",
    "asahotak": "Asah Otak",
    "susunkata": "Susun Kata",
    "mediafire": "MediaFire",
    "gitclone": "Git Clone",
    "ssweb": "Screenshot Web",
    "qr": "QR Code",
    "removebg": "Hapus Background",
    "hd": "Foto HD",
    "tourl": "Upload Gambar",
    "shortlink": "Shortlink",
    "postermusic": "Poster Musik",
    "tutorial": "Tutorial RPG",
    "kerja": "Kerja RPG",
    "profilerpg": "Profil RPG",
}
DAY_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]  # index: Sunday=0


def label_for(name: str) -> str:
    return LABELS.get(name, name.replace("_", " ").title())


def main() -> int:
    wib = datetime.timezone(datetime.timedelta(hours=7))
    now = datetime.datetime.now(wib)
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)
    today_ms = int(today.timestamp() * 1000)

    day_parts = []
    for i in range(6, -1, -1):
        d = today - datetime.timedelta(days=i)
        s = int(d.timestamp() * 1000)
        day_parts.append(
            f"SELECT 'DAY', {(d.weekday() + 1) % 7}, COUNT(*) FROM feature_hits "
            f"WHERE hit_at >= {s} AND hit_at < {s + 86400000}"
        )
    sql = "; ".join([
        "SELECT 'users', COUNT(*) FROM users",
        "SELECT 'groups', COUNT(*) FROM groups",
        "SELECT 'hits_total', COUNT(*) FROM feature_hits",
        f"SELECT 'hits_today', COUNT(*) FROM feature_hits WHERE hit_at >= {today_ms}",
        "SELECT 'success_pct', ROUND(100.0*SUM(success)/COUNT(*),1) FROM feature_hits",
        *day_parts,
        "SELECT 'TOP', feature, COUNT(*) h FROM feature_hits "
        "WHERE category NOT IN ('tools','general','admin','owner') "
        "GROUP BY feature ORDER BY h DESC LIMIT 6",
    ]) + ";"

    remote = f'{SQLITE} {DB} "{sql}"'
    try:
        out = subprocess.run(SSH + [remote], capture_output=True, text=True,
                             timeout=120, check=True)
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as e:
        print(f"ERROR: ssh/sqlite gagal: {e}", file=sys.stderr)
        return 1

    vals, daily, tops = {}, [], []
    for line in out.stdout.splitlines():
        parts = line.split("|")
        if len(parts) < 2:
            continue
        key = parts[0]
        if key == "DAY" and len(parts) == 3:
            daily.append({"label": DAY_ID[int(parts[1])], "hits": int(parts[2])})
        elif key == "TOP" and len(parts) == 3:
            tops.append({"name": parts[1], "label": label_for(parts[1]),
                         "hits": int(parts[2])})
        else:
            vals[key] = parts[1]
    if len(daily) != 7 or len(tops) < 1 or "hits_total" not in vals:
        print(f"ERROR: hasil tidak lengkap: {vals} daily={len(daily)} tops={len(tops)}",
              file=sys.stderr)
        return 1

    data = {
        "updated_at": now.isoformat(timespec="seconds"),
        "total_hits": int(vals["hits_total"]),
        "users": int(vals["users"]),
        "groups": int(vals["groups"]),
        "hits_today": int(vals["hits_today"]),
        "success_pct": float(vals["success_pct"]),
        "features": 287,  # total fitur tampil menu v1.2.5 (RPG Tempest 150)
        "top_features": tops,
        "daily": daily,
    }

    (SITE / "stats.json").write_text(
        json.dumps(data, indent=2, ensure_ascii=False, sort_keys=True) + "\n",
        encoding="utf-8")

    # Patch the FALLBACK literal in index.html (same key order as the site).
    fb = {
        "updated_at": data["updated_at"],
        "total_hits": data["total_hits"], "users": data["users"],
        "groups": data["groups"], "hits_today": data["hits_today"],
        "success_pct": data["success_pct"], "features": data["features"],
        "top_features": [{"label": t["label"], "hits": t["hits"]} for t in tops],
        "daily": data["daily"],
    }
    fb_json = json.dumps(fb, indent=2, ensure_ascii=False)
    fb_lines = fb_json.splitlines()
    fb_indented = fb_lines[0] + "\n" + "\n".join(
        ("  " + ln if ln else ln) for ln in fb_lines[1:])
    html_path = SITE / "index.html"
    html = html_path.read_text(encoding="utf-8")
    new_html, n = re.subn(r"const FALLBACK =\s*\{.*?\n\s*\};",
                          "const FALLBACK = " + fb_indented + ";",
                          html, count=1, flags=re.DOTALL)
    if n != 1:
        print("ERROR: blok FALLBACK tidak ditemukan di index.html", file=sys.stderr)
        return 1
    html_path.write_text(new_html, encoding="utf-8")

    # Publish: commit + push when the site files changed (Vercel deploy
    # follows the push automatically). Local-only failures here do not
    # fail the refresh itself.
    try:
        def git(*args):
            return subprocess.run(["git", "-C", str(HERE), *args],
                                  capture_output=True, text=True, timeout=120)
        if git("rev-parse", "--is-inside-work-tree").returncode == 0:
            git("add", "public/bot/stats.json", "public/bot/index.html")
            if git("diff", "--cached", "--quiet").returncode != 0:
                c = git("commit", "-m", f"stats: refresh {data['updated_at']}")
                p = git("push", "origin", "main")
                if c.returncode != 0 or p.returncode != 0:
                    print(f"WARN: git publish gagal: {c.stderr.strip()} "
                          f"{p.stderr.strip()}", file=sys.stderr)
    except Exception as e:  # never let publishing break the refresh
        print(f"WARN: git publish error: {e}", file=sys.stderr)

    print(f"OK total={data['total_hits']} users={data['users']} "
          f"today={data['hits_today']} at {data['updated_at']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
