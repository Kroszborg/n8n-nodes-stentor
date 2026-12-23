# Contributing

Issues and pull requests are welcome.

```sh
npm ci
npm run lint       # n8n's community node rules
npm run typecheck
npm test
npm run build
npm run dev        # runs n8n locally with the node loaded (needs Docker or Podman)
```

The node must keep working as a verified n8n community node: no runtime dependencies, no
environment variables or file access in node code, and English text throughout.
