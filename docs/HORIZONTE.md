# Horizonte · teste de combate

Na Prévia HUD 0.7.10, abra Configurações do módulo → Organização do combate → Horizonte. A escolha vale para o cliente local. Original continua sendo o padrão e conserva os blocos personalizados. Use apenas um OtherSide ativo no mundo.

A rodada fica no alto. Os inimigos ficam à esquerda e os cartões de PV e PM dos aliados ficam à direita. O cartão continua acionando turnos e recebendo a seleção de cura. No canto inferior direito, a lista de ações cede seu lugar à magia, descrição ou seleção de alvos. Feche com o X ou use Voltar.

A seta do mestre abre as ferramentas de mesa, incluindo Exploração e Interlúdio. Em palco estreito, o comando da criatura fica sob a equipe. Horizonte usa posições automáticas e limita a ampliação para manter os comandos na tela. O posicionamento manual continua em Original. O mapa e as coordenadas dos tokens não mudam.

## Verificação

Com Chromium instalado e Playwright disponível, execute na raiz do projeto.

```sh
HORIZON=1 CHROMIUM_PATH=/usr/bin/chromium HUD_CAPTURE=/tmp/hz- node prototype/hud-2/verify-combat.cjs
```

O teste usa fichas simuladas e sentinelas ilustrativas. As ilustrações de teste ficam fora do pacote. Confira com a arte do mundo, com o chat aberto e fechado, nas duas funções da mesa.
