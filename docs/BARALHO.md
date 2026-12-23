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

## Ajustes e verificação por perfil

Na HUD Baralho, use **Mesa → Ajustes da mesa** ou **Minha tela**. O selo Mesa identifica os valores compartilhados. Local identifica os valores do cliente. Os jogadores recebem somente opções locais. O painel lê as opções públicas registradas pelo módulo. O painel nativo do Foundry continua disponível, inclusive para reativar a HUD quando desligada. Para sair da transmissão manual, dê um clique duplo no canto superior esquerdo.

As abas são Minha tela, Mesa, Viagem, Apresentação, Transmissão, Foundry e Outros estilos. Abas sem opções disponíveis para o perfil ficam ocultas. A edição do caminho dos retratos de NPCs aceita texto. O seletor de pastas continua nas configurações nativas.

### Cobertura do teste de navegador

O arquivo `prototype/hud-2/verify-paper.cjs` abre o código da HUD no Chromium com documentos e APIs simulados. As capturas usam dados fictícios. Para reproduzir, crie uma pasta de destino e configure HUD_CAPTURE com a barra final. O script verifica também os controles disponíveis, o texto privado no DOM e as alterações de preferências.

| Cena | Perfis | Estados verificados |
| --- | --- | --- |
| Combate | Mestre, dono, observador, OBS, transmissão manual | Escolha de turno, herói, criatura e participante oculto |
| Mapa | Mestre, jogador, OBS, transmissão manual e prévia do mestre | Votação, editor, ameaça, perigo, descoberta e masmorra |
| Descanso | Mestre, jogador, OBS e transmissão manual | Antes e depois do descanso, mais um cenário de escolha de atividade |
| Preparação | Mestre, jogador, OBS e transmissão manual | Painel de preparação ou espera |
| Ajustes | Mestre e jogador | Abas, escopos, cancelar e salvar um campo local |

O teste usa a estrutura real da HUD com uma camada simulada de dados. Não certifica o transporte por socket, a renderização PIXI, o carregamento pelo OBS, as permissões do servidor ou as janelas nativas de outros módulos. Antes de publicar, conferir no Foundry v14 a névoa com regiões inéditas, a troca de cena, o retorno à exploração, um ataque múltiplo com o Azure e a emissão de som na transmissão. Conferir também os diálogos de cenário, elenco, assentamentos, Forja, Estudar e fim da sessão com dados reais.
