# Casa Clara · backlog técnico

## Versões

| Base | Estado |
| --- | --- |
| Atelier 2.0 · `main` · `5396248` | Versão estável em produção. A entrada anterior continua disponível em `Index.html.html`. |
| Atelier 2.1 · `dev/atelier-2-1` · `ce1b077` | Prévia histórica de materiais e interação em `atelier-preview.html`. |
| PR #1 · `improve/mobile-controls-20261129` · `baed5ba` | Rascunho anterior de controles. Seu histórico é base da Visita 2.2. |
| Visita 2.2 · `dev/visita-2-2` | Candidato estático com planta, ambientes, percurso, colisões e testes. |

## 30/11/2026 · Aberturas entre ambientes

A visita 3D abre dois vãos sem portas, de 4,65 m entre Executivo e Lounge e de 3,26 m entre Biblioteca e Café. As larguras são dimensões usadas no modelo conceitual. O Laboratório mantém as divisórias, as passagens e a entrada pelo sul.

Os testes de planta percorrem as extremidades dos novos vãos nos dois sentidos e confirmam o bloqueio fora das passagens do Laboratório. Os enquadramentos do Lounge e do Café mostram a ligação correspondente na visita guiada. [Capturas da visita 3D](docs/visita-aberturas.jpg).

## 29/11/2026 · Visita 2.2

| Entrega | Critério e evidência |
| --- | --- |
| Planta e circulação | Planta conceitual 1.0 e livros técnicos consultados. Área interna de 15 × 12 m, jardim de 15 × 4 m e pé-direito de 5,4 m no norte e 3 m no sul. O teste de planta percorre, nos dois sentidos, a entrada sul, as cinco passagens internas e os dois acessos ao jardim. |
| Visita guiada | Passa uma vez pelos seis ambientes. Anterior, Próximo, Concluir e saída manual testados em Chromium desktop e no modo móvel. |
| Passeio e colisões | WASD e toques entram pelo acesso sul. O marcador para diante da bancada do laboratório enquanto o comando de avançar permanece ativo. Testes do modelo cobrem outros sólidos, o vidro e o espelho d’água. |
| Luz, materiais e paisagismo | Modos manhã, fim de tarde e noite alteram a imagem renderizada. Capturas revisadas para paleta, estantes, mobiliário, árvore e eixos visuais. [Prancha do candidato](docs/visita-2-2.jpg). |
| Recuperação | Chromium testado com WebGL indisponível, navegação para a versão estável, perda de contexto e restauração no mesmo documento. |
| Custo de renderização | Com Chromium e SwiftShader, a vista geral executou 51 chamadas WebGL por quadro aquecido, ante 87 antes do agrupamento das cadeiras. A contagem inicial acumulada passou de 244 para 136. O teste também confirma zero novas chamadas com a vista em repouso. As contagens incluem chamadas WebGL e não medem latência, memória ou FPS de aparelhos físicos. |

Os cenários usam geometrias e texturas procedurais. A implantação segue a planta conceitual, com aberturas estimadas pelo desenho esquemático. As dimensões dos ambientes vêm da planta e dos livros. As imagens de referência e as fichas da Clara V2.0 permanecem na origem privada.

## Próximas ações

| Prioridade | Critério de aceitação | Evidência esperada |
| --- | --- | --- |
| P0 · Dispositivos físicos · #2 | Passar pela visita e pelo passeio em Safari iOS e Chrome Android, em retrato e paisagem. Medir primeira imagem, tempo de quadro e memória em movimento. | Tabela com aparelho, versão, resolução e métricas. Vídeo curto dos fluxos e de retomada após bloquear a tela. |
| P1 · Direção de arte | Refinar vegetação, tecidos, estofados, luz indireta e escala visual do detalhe em cada ambiente. Conferir objetos fixos e proporções lado a lado com a referência em ambiente privado. | Uma captura antes/depois por ambiente e lista dos detalhes aprovados e pendentes. |
| P1 · Geometria e visibilidade | Testar rotas completas com a câmera livre em todas as passagens, junto a vidros e cantos. Revisar enquadramentos após rotação do aparelho em cada etapa. | Matriz de rotas e capturas em retrato e paisagem. |
| P2 · Presença da Clara | Uma eventual integração da personagem usa apenas os masters oficiais aptos para esse uso e passa por validação de rosto, proporções e continuidade. | Comparação privada com os três arquivos oficiais da Clara V2.0. |

## 30/11/2026 · Jardim perimetral e continuidade

O jardim contorna os quatro lados. As vistas de oeste, leste e sul entram pelo Lounge, Café e Laboratório, respectivamente.

- [Antes e depois dos dois lados de cada passagem](docs/visita-continuidade.jpg). As tomadas usam as mesmas câmeras para conferir os eixos e permitem comparar estantes, sofá, lareira, bancada e vista do jardim.
- Veios mais definidos na nogueira e no travertino, iluminação embutida nas prateleiras e folhagem em primeiro plano junto aos vidros laterais.
- Critério para concluir P0: percorrer os seis ambientes em Safari num iPhone físico nas duas orientações, soltar os controles durante movimento, testar giro e zoom e verificar retomada após bloquear a tela. Registrar modelo, versão, fluidez observada e vídeo.
- Próximo ciclo visual: repetir a comparação nos seis ambientes isolados e acrescentar iluminação do jardim à noite, depois de medir o custo em aparelho físico.

## Revisão da implantação e dos interiores

A fachada oeste do Lounge agora tem vidro baixo e a lareira fica na parede em frente ao sofá. O Executivo e a Biblioteca receberam identificação Casa Clara e plantas nas estantes. O Laboratório ganhou um painel de ideias e vidro ampliado junto à entrada sul, mantendo as divisórias. O Café usa parede lateral contínua e mantém a passagem para a Biblioteca. A cascata fica no jardim norte e a piscina no jardim leste, visível na vista aérea. O passeio mantém seu perímetro anterior.

Critério de aceitação: comparar as vistas dos seis ambientes e a implantação aérea, verificar as passagens e as colisões em desktop e mobile. Próxima ação: validar a fluidez desta revisão no iPhone físico.

## Integração com o Provador

O link Casa em 3D leva o nome do look e a atividade em fragmento de URL. Esportivo entra no Jardim, Noite entra no Lounge e as demais coleções entram no Executivo. A Casa exibe o look e a atividade escolhidos.

O próximo marco requer um avatar rigado e validado contra os três masters Clara V2.0, figurinos compatíveis e uma fonte privada autorizada para o Morning Show. Aceitação: escolher a roupa no Provador, acompanhar a Clara caminhando e sentando no Executivo e acessar o conteúdo real da atividade.

### Roteiro no Executivo

O fluxo de look do dia abre o Morning Show no Executivo. O roteiro colado fica na sessão da página e o áudio usa apenas voz local em português, quando habilitada no aparelho. A fonte automática do roteiro e o avatar com os figurinos continuam pendentes. A busca no Brain Pessoal por GLB não retornou um avatar validado.
