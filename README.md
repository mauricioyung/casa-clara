# Casa Clara · Visita 2.2

Visita 3D à Casa Clara com planta, passeio livre e percurso guiado por seis ambientes. O percurso é conduzido por **Anterior** e **Próximo** e começa no laboratório, junto ao acesso sul. Para andar, use as setas na tela ou WASD. Arraste para girar a câmera e use a pinça, a roda do mouse ou os botões de zoom para ajustar o enquadramento.

## Abrir a visita

    python -m http.server 8765

Abra [localhost:8765](http://localhost:8765). A renderização usa WebGL e o Three.js distribuído com o repositório. O link **Versão estável** abre a experiência anterior.

## Validar

    node --test tests/plan.test.mjs
    python -m pip install playwright
    python -m playwright install chromium
    VISUAL_EVIDENCE=/tmp/casa-clara-evidencias python tests/browser.py

Use `CHROMIUM_PATH` para apontar para um Chromium já instalado. `VISUAL_EVIDENCE` é opcional. O teste inicia seu próprio servidor HTTP local. Consulte [o backlog](BACKLOG.md) para critérios e evidências.
