# Canal de prévia da HUD 2.0

Instalação no Foundry: cole a URL pública deste `module.json` no campo **Manifest URL**.
O pacote usa o ID `otherside-combat-v2-preview`: não substitui nenhuma das instalações
estáveis nem copia seus dados automaticamente. Ative só uma versão de OtherSide Combat
por mundo. Teste numa cópia do mundo, nunca no mundo principal.

Esta prévia, `0.1.0-preview.1`, foi empacotada do commit
`0a9fa02a5dfbed052bd53c2f73cab1e9bceb7e11`. A única mudança no código do pacote, em
comparação com esse commit, é o identificador em `scripts/util.mjs`. O manifesto
também contém identificação e URLs próprias para esta distribuição.

Para reproduzir em um clone do repositório:

```bash
python foundry-preview/build-preview.py 0a9fa02a5dfbed052bd53c2f73cab1e9bceb7e11 0.1.0-preview.1 /tmp/otherside-preview
```

Mantenha o link do manifesto estável. Atualizações futuras recebem um ZIP versionado
novo e o manifesto passa a apontar para ele. Este canal não usa nem muda a release
estável.

Para testar a mudança, selecione **HUD 2.0 experimental → Sinal partido** e abra um
combate. O recorte cobre a faixa de turno e o painel de resultados. **HUD clássica**
volta à aparência antiga. Os testes de navegador foram feitos com o Foundry
simulado, não numa mesa real.


## Prévia 0.1.0-preview.2

O mesmo manifesto agora instala o código de `b8f7bff9adade0feb3bcf12438533336b150bedf`: a Exploração tem faixa, contexto e painel do mestre próprios do Sinal partido. A versão anterior continua arquivada. Use Atualizar no Foundry para manter a mesma instalação de prévia.

## Prévia 0.2.0-preview.1

Pacote gerado a partir da versão estável 0.2.0 (commit e3568a7), com ID e URLs de prévia preservados. No cartão **OtherSide Combat V2 — Prévia HUD**, clique em **Atualizar**. Se já havia escolhido outro tema, selecione **Estilo da HUD → Cartografia** nas configurações do módulo.

```bash
python foundry-preview/build-preview.py e3568a7 0.2.0-preview.1 foundry-preview
```
