# Horizonte · teste de combate

Na Prévia HUD 0.7.12, o mestre escolhe **Configurações do módulo → Interface · HUD de combate → Horizonte · vertical**. A escolha vale para o mundo inteiro. Na primeira entrada, o mestre ativo transfere sua escolha anterior deste navegador. Original continua disponível e conserva as posições personalizadas. Use apenas um OtherSide ativo no mundo.

A rodada fica no alto. Os inimigos ficam à esquerda e os cartões de PV e PM dos aliados ficam à direita. O cartão continua acionando turnos e recebendo a seleção de cura. No canto inferior direito, as listas de itens e magias abrem acima dos comandos, com custo e resumo. Feche com o X ou use Voltar.

A seta do mestre abre as ferramentas de mesa, incluindo Exploração e Interlúdio. O painel do mestre fica sob as barras das criaturas. O grupo recua quando o chat ocupa a direita. Horizonte usa posições automáticas e limita a ampliação para manter os comandos na tela. O posicionamento manual continua em Original. O mapa e as coordenadas dos tokens não mudam.

## Verificação

Com Chromium instalado e Playwright disponível, execute na raiz do projeto.

```sh
HORIZON=1 CHROMIUM_PATH=/usr/bin/chromium HUD_CAPTURE=/tmp/hz- node prototype/hud-2/verify-combat.cjs
```

O teste usa fichas simuladas e sentinelas ilustrativas. As ilustrações de teste ficam fora do pacote. Confira com a arte do mundo, com o chat aberto e fechado, nas duas funções da mesa.

## Chão de combate

O mestre escolhe **Cenário → Superfície** por cena. Confira a prévia antes de aplicar.

- **Sem extensão** preserva o enquadramento original e aceita vídeo.
- **Extensão automática** projeta a faixa inferior de uma imagem fixa em perspectiva. Use uma faixa com pouca vegetação ou objetos.
- **Textura personalizada** aceita uma imagem própria. Prefira texturas sem emendas. Também há sete materiais desenhados localmente por código, sem IA.

Ajuste a altura e a perspectiva para alinhar o piso aos pés das criaturas. A transição suaviza o início da projeção ou a mistura da textura com o fundo. A formação dos novos encontros acompanha o piso. Tokens já colocados mantêm suas coordenadas. Ao fim do combate, o fundo original volta.
