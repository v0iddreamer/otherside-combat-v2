# Baralho de papel

Na branch `feat/baralho-papel`, o mestre seleciona **Interface · HUD de combate → Baralho de papel** nas configurações ou escolhe o layout durante a preparação. A configuração vale para a mesa. Original e Horizonte continuam disponíveis.

## Como testar

1. Prepare um combate com três ou mais criaturas. Confira a orientação da arte na preparação. Durante o combate a roda substitui visualmente a formação. Os documentos dos tokens continuam no mapa, com a posição original.
2. No turno do herói, abra Magia. Use a roda do mouse ou as setas para navegar. Clique com o botão direito para expandir a descrição. Selecione uma carta e escolha alvos. Clique no cartão de um aliado ou na criatura desejada. A última criatura selecionada vem à frente. As outras permanecem marcadas em ações múltiplas.
3. No turno de uma criatura, confira a seleção privada e o sorteio do mestre. Verifique em outro cliente a revelação dos retratos após a rolagem. Confira o dano no ator correto. Teste também redução de movimento e o retorno ao Horizonte.
4. No mapa, abra Rolar viagem. Revise a ameaça sugerida, mude a carta e confirme a rolagem. Os modificadores continuam vindo da ficha.
5. No descanso, confira os laços pendentes, abra as atividades e confirme uma escolha com a transmissão ligada.

## Verificação

Execute `npm run check` e `node prototype/hud-2/verify-paper.cjs` com Playwright e Chromium disponíveis. A variável CHROMIUM_PATH permite escolher o executável. O teste usa documentos simulados. Para gerar capturas, defina HUD_CAPTURE com o caminho de um diretório existente e a barra final.

Falta validar em mesa a sincronização entre clientes, as animações com PIXI e módulos externos, tokens animados, permissões e névoa. A roda usa imagens estáticas. Exploração, descanso e diálogos auxiliares ainda usam parte da estrutura visual dos temas anteriores. A branch não altera o manifesto de atualização estável.
