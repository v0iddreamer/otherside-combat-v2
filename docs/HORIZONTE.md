# Horizonte · teste de combate

Na Prévia HUD 0.7.11, abra Configurações do módulo → Organização do combate → Horizonte. A escolha vale para o cliente local. Original continua sendo o padrão e conserva os blocos personalizados. Use apenas um OtherSide ativo no mundo.

A rodada fica no alto. Os inimigos ficam à esquerda e os cartões de PV e PM dos aliados ficam à direita. O cartão continua acionando turnos e recebendo a seleção de cura. No canto inferior direito, a lista de ações cede seu lugar à magia, descrição ou seleção de alvos. Feche com o X ou use Voltar.

A seta do mestre abre as ferramentas de mesa, incluindo Exploração e Interlúdio. Em palco estreito, o comando da criatura fica sob a equipe. Horizonte usa posições automáticas e limita a ampliação para manter os comandos na tela. O posicionamento manual continua em Original. O mapa e as coordenadas dos tokens não mudam.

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
