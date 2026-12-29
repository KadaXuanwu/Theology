"""The vectors that ../worker.mjs asks for: reads .cache/worker-texts.json, writes .cache/worker-vectors.bin (1,024 numbers of 32
bits for each text). The texts come as the live Worker would send them to Cloudflare, with the task in front of a message."""

import json

import rank as R
from common import CACHE
from round2 import QWEN

texts = json.loads((CACHE / "worker-texts.json").read_text(encoding="utf-8"))
(CACHE / "worker-vectors.bin").write_bytes(R.embed(QWEN, texts).tobytes())
