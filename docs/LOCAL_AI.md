# Local inference

Use the official llama.cpp server (tested b13574, Windows CPU) and [Qwen2.5 0.5B Instruct Q5_K_M](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q5_k_m.gguf). Store the GGUF outside Git as .local/qwen.gguf. Verify SHA256 041474553fcabfc2a2d67903f9d2c2e50bd92528e670da4f33b5d0ce6e59fd55.

    llama-server -m .local/qwen.gguf --host 127.0.0.1 --port 8089 -t 2 -tb 2 -c 2048 -np 1 --no-webui

Set AI_PROVIDER=local and AI_DAILY_LIMIT=60000 in .env. Leave LOCAL_AI_CONTAINER unset. Keep Groq credentials empty. Start PostgreSQL, build and start the app as in README. Use a dedicated kriktest database for the following probe.

    node --env-file=.env --import tsx scripts/probe-local.mjs

Each request needs a valid model choice. Local commentary uses a llama.cpp grammar accepting one of A, B and C. Interactive requests use schema-constrained choices. Commentary uses a ball-conditioned caption style and factual rendering. The model can repeat styles. Ask chooses an intent and the server computes statistics. Misclassification is possible. Moderation accepts a narrow set of performance criticisms after a valid verdict. Unavailable inference fails closed for chat and Ask. New deliveries take priority over historical backfill. The daily request ceiling is shared across tasks. At about 2.65 seconds per delivery expect roughly 32600 commentary calls per day for demo plus roughly 16000 for harbour before retries, scheduled games, imported backlog and fan requests. This local limit is not an allowance for hosted models.

For deployment validation combine compose.production.yaml and compose.inference.yaml. Set LLAMA_SERVER_IMAGE to a pinned compatible server image and MODEL_DIR to a dedicated directory containing only qwen.gguf. Keep inference private. Validate resource capacity and HTTPS/WSS before release.
