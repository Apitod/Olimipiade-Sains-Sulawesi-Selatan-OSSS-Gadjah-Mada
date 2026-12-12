#!/usr/bin/env python3
"""
Generate audio MP3 untuk prototipe OSM.

Jalankan:
    uv run --with edge-tts tools/gen-audio.py

Hasil: audio/<nama>.mp3

Kenapa pre-generate, bukan TTS runtime:
- konsisten di semua device (Android murah sering tidak punya voice id-ID)
- nol latensi saat ujian
- nol biaya per peserta
Produksi: ganti engine ke Google Cloud TTS (id-ID-Neural2-A) dengan alur yang sama.
"""
import asyncio
import os
import sys

try:
    import edge_tts
except ImportError:
    sys.exit("edge-tts belum terpasang. Jalankan: uv run --with edge-tts tools/gen-audio.py")

VOICE = "id-ID-GadisNeural"
RATE = "-8%"     # sedikit lebih lambat, ramah anak
PITCH = "+2Hz"   # sedikit lebih hangat

ITEMS = {
    # UI
    "intro": "Halo! Ayo kita mulai latihan sains. Semangat!",
    "panduan": "Pilih satu jawaban. Kalau belum jelas, tekan tombol kuning untuk mendengar soalnya.",
    "benar": "Hebat!",
    "salah": "Belum tepat.",
    "waktu": "Waktunya hampir habis.",

    # Soal 1
    "q1": "Mana yang termasuk benda hidup?",
    "q1a": "Kucing", "q1b": "Batu", "q1c": "Meja", "q1d": "Bola",

    # Soal 2
    "q2": "Ada berapa banyak apel?",
    "q2a": "Dua", "q2b": "Tiga", "q2c": "Empat", "q2d": "Lima",

    # Soal 3
    "q3": "Mana yang bentuknya bulat?",
    "q3a": "Kotak", "q3b": "Segitiga", "q3c": "Bulat", "q3d": "Bintang",

    # Soal 4
    "q4": "Hewan mana yang bisa terbang?",
    "q4a": "Ikan", "q4b": "Burung", "q4c": "Sapi", "q4d": "Ular",

    # Soal 5
    "q5": "Mana hewan yang paling besar?",
    "q5a": "Semut", "q5b": "Burung", "q5c": "Gajah", "q5d": "Ikan",
}


async def main() -> None:
    out_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "audio")
    out_dir = os.path.normpath(out_dir)
    os.makedirs(out_dir, exist_ok=True)

    for name, text in ITEMS.items():
        path = os.path.join(out_dir, f"{name}.mp3")
        if os.path.exists(path) and os.path.getsize(path) > 0:
            print(f"skip  {name}.mp3")
            continue
        comm = edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH)
        await comm.save(path)
        print(f"ok    {name}.mp3  ({os.path.getsize(path)//1024} KB)  \"{text[:40]}\"")


if __name__ == "__main__":
    asyncio.run(main())
