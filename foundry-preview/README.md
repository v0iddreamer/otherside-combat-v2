# Prévia HUD · Cartografia

O cartão **OtherSide Combat V2 — Prévia HUD** usa o ID `otherside-combat-v2-preview` e este [manifesto de atualização](https://raw.githubusercontent.com/v0iddreamer/otherside-combat-v2/hud-2-preview/foundry-preview/module.json). Ative apenas uma versão do OtherSide por mundo. Use uma cópia de teste.

A versão 0.4.0 reformula a HUD de descanso, viagem, combate e turnos sem alteração de mecânicas, dados ou preferências. Em **Ajustes → Personalizar → Estilo da HUD**, selecione **Cartografia** se uma escolha anterior estiver ativa.

## Publicar uma atualização

A identificação do canal fica no ID e no título. O [Foundry](https://foundryvtt.com/article/intro-development/) não suporta sufixos de pré-lançamento ao verificar versões. Use três números separados por pontos, sempre superiores à versão publicada. Preserve os ZIPs históricos e o endereço do manifesto.

```bash
python foundry-preview/build-preview.py e8afae0 0.4.0 foundry-preview
```
