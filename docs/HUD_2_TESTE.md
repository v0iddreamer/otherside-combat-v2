# HUD 2.0 experimental: primeiro teste no Foundry

**O que mudou:** Sinal partido está disponível na V2 como tema experimental
por cliente. A nova aparência está na faixa de rodada/turno e no painel de
resultados em combate. Magias, alvos, aplicação, permissões e demais regras
seguem os caminhos anteriores. A opção não sobrescreve o tema pessoal ou da
mesa. Controlar tema e layout separadamente também permite acrescentar novas
paletas sem reconstruir os componentes.

## Como testar sem tocar no mundo principal

1. Use uma cópia de teste dos dados/mundo no **Foundry 14 + ProjectFU 5**. Mantenha backup.
2. Extraia a pasta `otherside-combat-v2` do ZIP na pasta `Data/modules` da instalação de teste, sem mesclar arquivos com uma cópia anterior. Não substitua a instalação que usa normalmente.
3. Reinicie o Foundry. No mundo de teste, ative **OtherSide Combat V2** e mantenha o OtherSide original desativado nesse mundo. Os dois não devem rodar juntos.
4. Em **Configurações do módulo**, escolha **HUD 2.0 experimental → Sinal partido**. A opção é por cliente e começa em **HUD clássica**. Voltar a **HUD clássica** desfaz apenas a mudança visual.
5. Abra um combate. Confira rodada e lado da vez. Faça uma ação com pelo menos dois alvos se já tiver uma cena pronta; confira se o painel está legível, se **Ver no chat** abre o chat e se voltar à HUD clássica preserva o tema anterior. Se algo falhar, mande o sintoma e uma captura, sem precisar coletar log.

## Evidência e limites

- `npm run check` passou, incluindo três testes da seleção de tema e da faixa real do Shell.
- A checagem de navegador carregou Shell e Results reais com um ambiente Foundry simulado. Cobriu 12 combinações de resolução, chat e papel, lista longa, botão Ver no chat, fechamento, retorno à HUD clássica e perfil de transmissão.
- Não é release pública nem atualização da versão instalada. Não houve validação numa mesa real; ainda faltam a migração dos demais componentes e os testes das ações e da sincronização dentro do Foundry.

Para repetir a checagem visual automatizada com Playwright e Chromium:
`node prototype/hud-2/verify-foundry-shell.cjs`. Opcionalmente informe
`PLAYWRIGHT_MODULE` e `CHROMIUM_PATH` para usar instalações locais.
