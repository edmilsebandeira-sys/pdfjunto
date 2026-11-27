# PDF Junto

Ferramentas de PDF gratuitas que funcionam **inteiramente no teu navegador**: juntar, dividir, organizar, editar, assinar, comprimir, converter, OCR em português, proteger e mais.

**Os ficheiros nunca saem do teu aparelho.** Este repositório existe para que qualquer pessoa possa confirmar isso.

🌐 [pdfjunto.com](https://pdfjunto.com)

## Como confirmar que nada é enviado

1. **Lê o código.** Não há servidor: o site é só HTML, CSS e JavaScript estáticos (pasta raiz e `js/`). Procura por `fetch(` ou `XMLHttpRequest` e vais ver que só são descarregadas bibliotecas públicas, nunca enviados ficheiros.
2. **Vê a regra de segurança.** O ficheiro [`vercel.json`](vercel.json) define uma *Content-Security-Policy* que proíbe o navegador de comunicar com qualquer servidor além do próprio site e das CDNs das bibliotecas (`cdn.jsdelivr.net`, `cdnjs.cloudflare.com`) e do Google Fonts.
3. **Testa.** Abre uma ferramenta, liga o modo de avião e usa-a. Ou abre as ferramentas de programador (F12 → Rede) e observa os pedidos.

## Bibliotecas usadas

| Biblioteca | Para quê |
|---|---|
| [pdf-lib](https://github.com/cantoo-scribe/pdf-lib) (fork @cantoo) | criar e alterar PDFs, senhas |
| [PDF.js](https://github.com/mozilla/pdf.js) | mostrar páginas e ler texto |
| [Tesseract.js](https://github.com/naptha/tesseract.js) | OCR (reconhecimento de texto) |
| [JSZip](https://github.com/Stuk/jszip) | descarregar várias páginas num .zip |
| [Lenis](https://github.com/darkroomengineering/lenis) | rolagem suave na página inicial |

Todas são carregadas de CDNs públicas com versões fixas.

## Estrutura

```
index.html          página principal (navegação por #/ferramenta)
js/core.js          utilitários, componentes e navegação
js/organizar.js     juntar, dividir, organizar, cortar…
js/editar.js        editar, assinar, ocultar, marca de água…
js/converter.js     imagens ↔ PDF, OCR, compactar…
js/ler.js           leitor de PDF
js/inicio.js        página inicial e animações
sw.js               funcionamento sem internet
vercel.json         cabeçalhos de segurança
```

Para correr localmente basta um servidor estático, por exemplo `python3 -m http.server`.

## Contacto

ola@pdfjunto.com · [Paga-me um café](https://ko-fi.com/pdfjunto)
