# AI feedback environment settings

## Provider chain (non-CUSTOM_ONLY modes)

1. User-supplied key from browser settings (`x-fallback-*` headers) — personal quota first
2. `NVIDIA_API_KEY` → `https://integrate.api.nvidia.com/v1`, `meta/llama-3.1-8b-instruct`
3. `GEMINI_API_KEY` → `https://generativelanguage.googleapis.com/v1beta/openai`, model `GEMINI_MODEL` (default `gemini-2.5-flash`)

`CUSTOM_ONLY` mode (default toggle off in the UI) uses only the user's own key and skips the Origin allowlist.

## Origin allowlist

The AI feedback endpoint supports an optional Origin allowlist:

```env
AI_ALLOWED_ORIGINS=https://your-domain.vercel.app
```

Use a comma-separated list for multiple deployment origins:

```env
AI_ALLOWED_ORIGINS=https://your-domain.vercel.app,https://preview-domain.vercel.app
```

Leave it empty for local development. When set, browser requests whose `Origin` header is not in the list will receive `403 Origin not allowed`.
