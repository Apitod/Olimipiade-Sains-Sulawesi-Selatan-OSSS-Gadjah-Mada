#!/usr/bin/env python3
"""Generate Indonesian neural MP3 for every question (tombol "Bacakan Soal").

Jalankan:
  uv run --with edge-tts -- python scripts/gen-audio.py \
      --email demo.panitia@osss2027.test --password osss2027

Alternatif: --url <SUPABASE_URL> --key <service_role_key> (tanpa login).

Output: web/assets/audio/<question_id>.mp3
Teks audio yang identik hanya di-generate sekali, lalu disalin ke pertanyaan lain.
"""
import argparse
import asyncio
import hashlib
import json
import os
import pathlib
import sys
import urllib.request

import edge_tts

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "web" / "assets" / "audio"
VOICE = os.environ.get("OSSS_TTS_VOICE", "id-ID-GadisNeural")
RATE = os.environ.get("OSSS_TTS_RATE", "-8%")


def post_json(url, payload, headers):
    req = urllib.request.Request(
        url, data=json.dumps(payload).encode(), headers=headers, method="POST"
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def get_json(url, headers):
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def resolve_auth(args):
    url = (args.url or os.environ.get("SUPABASE_URL", "")).rstrip("/")
    apikey = args.apikey or os.environ.get(
        "SUPABASE_PUBLISHABLE_KEY", "sb_publishable_dHJ1sII0npgxZM6ZKMSP2g_HnZRnhFK"
    )
    if not url:
        sys.exit("Butuh --url atau env SUPABASE_URL.")
    # service_role key dipakai langsung sebagai Authorization
    svc = args.key or os.environ.get("SUPABASE_SERVICE_KEY", "")
    if svc:
        return url, apikey, svc
    email = args.email or os.environ.get("OSSS_ADMIN_EMAIL", "")
    password = args.password or os.environ.get("OSSS_ADMIN_PASSWORD", "")
    if not email or not password:
        sys.exit("Butuh --email/--password atau --key (service_role).")
    res = post_json(
        f"{url}/auth/v1/token?grant_type=password",
        {"email": email, "password": password},
        {"apikey": apikey, "Content-Type": "application/json"},
    )
    token = res.get("access_token")
    if not token:
        sys.exit("Login gagal: " + str(res)[:200])
    return url, apikey, token


def fetch_questions(url, apikey, token):
    rows = get_json(
        f"{url}/rest/v1/questions?select=id,audio_text,prompt",
        {"apikey": apikey, "Authorization": f"Bearer {token}"},
    )
    return rows if isinstance(rows, list) else []


async def synth(text, path):
    await edge_tts.Communicate(text, VOICE, rate=RATE).save(str(path))


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url")
    ap.add_argument("--key")
    ap.add_argument("--apikey")
    ap.add_argument("--email")
    ap.add_argument("--password")
    ap.add_argument("--concurrency", type=int, default=6)
    args = ap.parse_args()

    url, apikey, token = resolve_auth(args)
    rows = fetch_questions(url, apikey, token)
    OUT.mkdir(parents=True, exist_ok=True)

    uniq = {}
    for r in rows:
        text = (r.get("audio_text") or r.get("prompt") or "").strip()
        if text:
            uniq.setdefault(text, []).append(r["id"])

    tmp = OUT / "_tmp"
    tmp.mkdir(exist_ok=True)
    sem = asyncio.Semaphore(args.concurrency)
    todo = list(uniq.keys())
    done = [0]

    async def one(text):
        h = hashlib.sha1(text.encode("utf-8")).hexdigest()[:16]
        cached = tmp / f"{h}.mp3"
        if not cached.exists():
            async with sem:
                await synth(text, cached)
        done[0] += 1
        print(f"[{done[0]}/{len(todo)}] {text[:70]}", flush=True)
        return cached

    results = await asyncio.gather(*(one(t) for t in todo))
    mapping = dict(zip(todo, results))

    for text, ids in uniq.items():
        blob = mapping[text].read_bytes()
        for qid in ids:
            dst = OUT / f"{qid}.mp3"
            if not dst.exists() or dst.stat().st_size != len(blob):
                dst.write_bytes(blob)

    for f in tmp.glob("*.mp3"):
        f.unlink()
    tmp.rmdir()
    print(f"Selesai: {len(uniq)} audio unik -> {sum(len(v) for v in uniq.values())} file di {OUT}")


if __name__ == "__main__":
    asyncio.run(main())
