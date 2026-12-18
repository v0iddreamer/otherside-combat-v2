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

## Prévia 0.1.0-preview.2: Exploração

A prévia anterior só aplicava o tema ao Combate. Com Sinal partido ativo, a nova
Exploração mostra a cena e o período na faixa superior, um cartão de terreno e
teste à esquerda, e controles de **Viagem** e **Mapa** em grupos separados à
direita. Os botões longos quebram a linha sem recorte. A seleção da rota, as
regras de viagem, os dados e a exibição de controles por papel continuam iguais.

Em um mundo de teste onde a prévia já está instalada, use **Atualizar** no cartão
de **OtherSide Combat V2 — Prévia HUD**. O endereço do manifesto não muda.
Abra a Exploração com a barra lateral aberta: **Avançar período** e
**Ver como jogador** devem caber inteiros. Com a HUD clássica selecionada, a
aparência anterior é mantida.

A verificação no navegador usa Shell e CSS reais com Foundry simulado. Testa
seis combinações de largura/barra lateral em Exploração e preserva os doze
cenários de Combate. Ainda não substitui validação no mundo do usuário.
