# OtherSide Combat V2 — Original e Horizonte (v0.9.14)

**Versão estável 0.9.14** · [Oráculo e galeria](docs/ORACULO.md) · [Auditoria das regras](docs/AUDITORIA-0.9.3.md) · [Arquitetura](docs/ARQUITETURA.md) · [Pendências](docs/PENDENCIAS-REGRAS.md)

[Manifesto de instalação](https://github.com/v0iddreamer/otherside-combat-v2/releases/latest/download/module.json) · [Guia de atualização e testes](docs/ESTABILIZACAO.md) · [Regras e limites](docs/REGRAS.md)

A versão estável da V2 reúne a Forja, a preparação de encontros em arena separada e as interfaces Original e Horizonte. O mestre escolhe a disposição da mesa em **Configurações → Interface · HUD de combate**. Use o Foundry 14 com o sistema ProjectFU 5.0.1.

**Importante:** instale na pasta `Data/modules/otherside-combat-v2` e **ative somente um** entre `otherside-combat` e `otherside-combat-v2` em cada mundo. Ambos gerenciam o mesmo fluxo de combate/exploração e podem conflitar se ativos simultaneamente.

O identificador da V2 é novo: configurações, bandeiras (flags) e dados vinculados ao ID antigo **não são copiados automaticamente**. Para quem usava a prévia da V2, existe uma revisão manual em **Ajustes → Dados da prévia**. Faça backup antes de testar e mantenha apenas a V2 ativa.

## Preparação para a 1.0

O desenvolvimento da geração de criaturas está congelado. A Forja continua acessível e as fichas existentes conservam suas automações. [Auditoria da versão](docs/AUDITORIA-1.0.md) · [Inventário de configurações](docs/CONFIGURACOES.md).

O mestre escolhe Original ou Horizonte para a mesa. Em **Ajustes → Aparência**, cada pessoa com acesso ao painel pode personalizar o visual. Todos também podem usar **Configurações do módulo → Aparência da HUD → Personalizar**. Escolha **Igual ao da mesa** para herdar a paleta. O usuário do OBS pode acompanhar o visual do mestre ativo.

## Versões da V2

- 0.9.14: Remove rotinas antigas, corrige a câmera da transmissão e impede que ações ocultas acionem a apresentação de combate do OtherSide.
- 0.9.13: Corrige os temas e o menu Ajustes nas HUDs Original e Horizonte, sincroniza o estilo da transmissão e evita reutilizar arenas ocupadas.
- 0.9.7 · A Forja combina feitiços de NPC, reconhece pedidos por nome e verifica o repertório ao criar a ficha.
- 0.9.6 · Oráculo reconhece intenções de combate, alerta sobre propostas semelhantes e amplia as escolhas de feitiços do Mago.
- 0.9.5: Biblioteca visual na Forja. Detecta as coleções locais de Ækashics e Tyler Warren, reaproveita o Azure e separa token, retrato e apresentação. O Oráculo aceita descrição, imagem ou ambiente.
- 0.9.4: O Oráculo reconhece 123 perfis, sugere criaturas por ambiente e separa dano de afinidades. A Forja oferece 164 sprites CC0 para ficha e token, com busca local e seleção opcional.
- 0.9.3: Integra turnos, alvos e Crise nas duas HUDs e na Forja. Corrige a contagem de votos na viagem, protege a distribuição de EXP contra duplicação e avisa sobre diferenças nas regras de Estudo e Crise do ProjectFU.
- 0.9.2: Corrige a inversão da cópia do alvo durante a animação de impacto do Azure com Sequencer. A criatura mantém a direção horizontal durante a tremida, antes da aplicação do dano.
- 0.9.1: Proteção da orientação dos tokens até o último golpe, grupos de alvos recolhidos, faixa de ataque centralizada, desfecho na cena e variações mecânicas no Oráculo.
- 0.9.0: Revisão das HUDs Original e Horizonte, automações de combate da Forja, comandos de chefe e integração da arena, viagens e interlúdios. Faça backup do mundo antes de migrar.
- 0.8.0 — [Guia de estabilização](docs/ESTABILIZACAO.md). Arena com retorno, confirmação de desfecho, EXP e descanso retomáveis, viagem, Estudo e Forja.

- 0.7.9 — Cura e apoio destacam os alvos nos cartões de vida, com a lista recolhida e sem retratos extras.
- 0.7.8: viagem automática, notificações para o grupo, preparação de combate em perigos e acampamento em ruínas.
- 0.7.7: revisão de assentamentos, acampamento, alvos, viagem, encontros, masmorras, recompensas e EXP. Veja [Regras e limites da automação](docs/REGRAS.md).
- 0.7.6: retratos e cores no acampamento, descrição ao lado da atividade, lembretes na ficha, serviços por assentamento e resultado de viagem no mapa.
- 0.7.5: Interlúdio com as 15 atividades de Natural Fantasy, seleção do grupo, benefícios, Cartografia por personagem e ingredientes na ficha.
- 0.7.4: retomada da rodada, ataques mais lentos, formação por tamanho e interlúdio com retratos nos temas Neon e Azul. Em Deslocamento, o mestre escolhe entre caminhada (padrão), veículo do grupo e transporte aéreo. Mapas anteriores mantêm as áreas reveladas e passam a traçar a rota a partir do próximo movimento.
- 0.7.3: viagem conduzida pelo mestre (LB pp. 106–108), faixas e menus unificados, AGIR visível, destaques por autor e encerramento automático.
- 0.7.2: retratos e cartões de alvo no estilo do turno ativo, comandos na cor do herói e nova faixa superior.
- 0.7.1: painel compacto de resultados, sem ping, ações duplicadas ou aplicação em ataques que erraram.
- 0.7.0: PV e PM para heróis e inimigos, seis patentes com Ultima integrada, comandos, retrato e painel do mestre no Neon. Azul 0.27 mantém o leque original.
- 0.6.0: OtherSide Neon e Azul 0.27, turnos sem inimigos derrotados, alvos, ações do chat, detalhes e modo de transmissão. Escolha o estilo em Ajustes → Personalizar → Estilo da HUD.
- 0.5.0: Arena e acampamento em cenas próprias, inimigos gerados com PV completos e velocidade dos ataques configurável (55% por padrão).
- 0.4.0: Cartografia no interlúdio, eventos, combate e transições. Escolha o estilo em Ajustes → Personalizar → Estilo da HUD e salve.
- 0.2.0: Cartografia é o padrão para novos clientes. Em Configurações do módulo → Estilo da HUD, escolha Cartografia, Sinal partido ou HUD clássica. A seleção anterior explícita é preservada. Para instalar use https://github.com/v0iddreamer/otherside-combat-v2/releases/latest/download/module.json em um mundo de teste.

- 0.1.0: Duplicação independente da base original 0.28.0, com manifesto, identidade de módulo e distribuição próprios.

---

[Arquivo histórico da V1](docs/HISTORICO-V1.md)
