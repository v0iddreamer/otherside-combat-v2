# Oráculo da Forja · prévia 0.7.17

Na preparação do combate, abra **Forja → Nova criatura → Oráculo · descrever criatura**. O mestre pode testar com **Usar exemplo** ou escrever uma descrição curta.

> Um cavaleiro morto-vivo que protege ruínas congeladas. Usa ataques de gelo. Chefe para quatro heróis de nível 6, agressivo em Crise.

1. Use **Gerar proposta**. O Oráculo interpreta palavras-chave em português e monta um rascunho de Criação rápida. O exemplo sugere uma Sentinela de nível 10, o patamar seguinte ao nível 6 do grupo. Confira a ameaça no encontro.
2. Leia as pistas e os avisos. Revise as escolhas sugeridas, inclusive as que você deixou em aberto. O termo “chefe” sozinho não concede Pontos Ultima. Restrições e frases ambíguas podem exigir ajustes manuais.
3. Confira os quatro traços, poderes, ataques e arte. A proposta preserva o retrato, o tema e o lugar. **Restaurar rascunho anterior** desfaz a última proposta enquanto ela estiver disponível.
4. Confirme a revisão e salve para criar a ficha. A inclusão nas listas de encontros é opcional.

## Importação manual opcional

Em **Usar ChatGPT manualmente**, clique em **Copiar prompt**. Confira o texto antes de compartilhá-lo. Ele inclui a descrição e contexto do encontro. Se desejar, envie o texto ao ChatGPT, cole a resposta em **Resposta JSON** e use **Validar e importar**. O módulo não envia dados automaticamente e dispensa API e Ollama.

Exemplo para testar diretamente no campo de resposta com as escolhas livres

```json
{"name":"Vigia","traits":["frio","leal","solitário","antigo"],"role":"sentinel","species":"construct","rank":"elite","level":10,"damage":"ice","attack":"Lança","skills":["multi"]}
```

A Forja calcula os valores da ficha. Se a resposta incluir um campo como `hp` ou uma habilidade desconhecida, corrija a resposta antes de importar.

## Limites

Uma criatura por vez. O catálogo é parcial. O texto livre serve para sugerir escolhas e não cria efeitos mecânicos. Consulte [métodos, referências e limites da Forja](FORJA.md) para revisar a ficha antes da sessão.
