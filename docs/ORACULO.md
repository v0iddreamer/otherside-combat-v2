# Oráculo da Forja · OtherSide V2

Na preparação do combate, abra **Forja → Nova criatura → Oráculo · descrever criatura**. O mestre pode testar com **Usar exemplo** ou escrever uma descrição curta.

> Um cavaleiro morto-vivo que protege ruínas congeladas. Usa ataques de gelo. Chefe para quatro heróis de nível 6, agressivo em Crise.

1. Use **Gerar proposta**. O Oráculo interpreta palavras-chave em português e monta um rascunho de Criação rápida. O exemplo sugere uma Sentinela de nível 10, o patamar seguinte ao nível 6 do grupo. Confira a ameaça no encontro.
2. Leia as pistas e os avisos. Revise as escolhas sugeridas, inclusive as que você deixou em aberto. O termo “chefe” sozinho não concede Pontos Ultima. Restrições e frases ambíguas podem exigir ajustes manuais.
3. Confira os quatro traços, poderes, ataques e arte. A proposta preserva o retrato, o tema e o lugar. **Restaurar rascunho anterior** desfaz a última proposta enquanto ela estiver disponível.
4. Use **Criar ficha** depois da revisão. A inclusão nas listas de encontros é opcional.

## Como comparar duas propostas

Com função e patente livres, experimente “lobo normal” e depois “lobo chefe de matilha”. A primeira proposta usa Caçador Soldado com Mordida, Emboscada e Isca. A segunda sugere Sentinela Campeão com Mordida Imobilizadora, Investida Alfa e aura. São escolhas editáveis de criação. Se o chefe lutar acompanhado, ajuste a equivalência em soldados. O nome de chefe por si só não dá Pontos Ultima.

Para pedir dois ataques a um Caçador, experimente “lobo caçador com dois ataques”. O ataque forte usa uma escolha de poder e impede ações e ataques livres até o fim do turno seguinte após o uso. A HUD aplica a restrição a criaturas da Forja. Confira ações disparadas diretamente pela ficha ou por macros. A opção **Adicionar ataque básico** fica no método **Livro Básico**. Gerar uma nova proposta pelo Oráculo volta à Criação rápida.

## Variações e exemplos de teste

Clique em **Gerar proposta** mais de uma vez na mesma janela. Uma função em aberto permite alternar perfis. Com a função definida, o Oráculo varia escolhas livres compatíveis, como afinidades secundárias e poderes. As possibilidades são finitas. Os números continuam vindo da Criação rápida. O Oráculo interpreta palavras-chave locais e não executa instruções livres como efeitos de ficha.

- **Soldado** alterna sentinela, caçador, brutamontes e mago sem promover a patente. Se houver espécie explícita, como em “rato soldado”, ela prevalece.
- **Fogo** sugere um elemental. Confira a afinidade e o tipo de dano na ficha. O mago recebe Ignis.
- **Rato de veneno** sugere uma fera sabotadora e aplica Envenenado ao acertar o ataque normal.
- **Gosma furtiva que derrete equipamentos e congela inimigos** usa gelo e Lento no ataque normal. O ataque forte corrosivo usa veneno quando disponível. A perda de equipamento fica a critério da mesa.

## Importação manual opcional

Em **Usar ChatGPT manualmente**, clique em **Copiar prompt**. Confira o texto antes de compartilhá-lo. Ele inclui a descrição e contexto do encontro. Se desejar, envie o texto ao ChatGPT, cole a resposta em **Resposta JSON** e use **Validar e importar**. O módulo não envia dados automaticamente e dispensa API e Ollama.

Exemplo para testar diretamente no campo de resposta com as escolhas livres

```json
{"name":"Vigia","traits":["frio","leal","solitário","antigo"],"role":"sentinel","species":"construct","rank":"elite","level":10,"damage":"ice","attack":"Lança","skills":["multi"]}
```

A Forja calcula os valores da ficha. Se a resposta incluir um campo como `hp` ou uma habilidade desconhecida, corrija a resposta antes de importar.

## Limites

Uma criatura por vez. O catálogo é parcial. O texto livre serve para sugerir escolhas e não cria efeitos mecânicos. Consulte [métodos, referências e limites da Forja](FORJA.md) para revisar a ficha antes da sessão.

## Testes com descrições de campanha

- “Lobo alfa” sugere Elite. Com a função Caçador fixada, o Oráculo tenta comprar o ataque forte antes dos demais poderes.
- “Alquimista enlouquecido, sacrificou a vila pela pedra filosofal, vilão menor, usa poções para atacar” sugere Humanoide Sabotador e preserva a classificação de Vilão. Os frascos usam ataques à distância. A pedra filosofal é uma motivação.
- “Cavaleiro morto vivo, guarda o cemitério e vê todos como seu carrasco, magia de sombra e veneno” sugere uma Sentinela com ataques de trevas e veneno. Confira os avisos se precisar de feitiços.
- Gere “robô” duas vezes no mesmo rascunho para variar nomes e ataques. Os repertórios locais são finitos.

Consulte as [automações e limitações](FORJA.md#automação-de-combate).
