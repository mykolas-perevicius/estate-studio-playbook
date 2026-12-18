# Keeping projects private

The bundled demo is self-contained. Videos and GLB files you choose are opened using browser file handles and object URLs. Selection does not require an upload. Your browser controls local storage, memory, cache and any data retained on a shared computer. As with any 3D program, open only files you trust.

## Reporting an issue

If GitHub offers private vulnerability reporting for this repository, use it for sensitive details. Otherwise open a minimal issue asking the maintainer for a private contact channel. Leave out private models, credentials and reproducible attack details in a public issue.

## Local projects

- Make a separate export copy of a source scene. Keep originals and signed footage outside the published tree.
- Embed media and maps in the GLB. Remote texture links are unsupported.
- Review a model for identifying information, author metadata, floor plans, family photographs and exterior views before sharing it.
- Bind any local media service to loopback, explicitly allow each asset and validate all state updates. The browser sample needs no access to a personal project.
- Never place passwords or keys in the page or its URL.
