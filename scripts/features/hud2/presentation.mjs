import { esc } from '../../util.mjs';

// Cada tema experimental tem um ID estável. As escolhas legadas continuam
// independentes; sair da HUD experimental devolve o tema pessoal anterior.
export const HUD2_THEMES = Object.freeze({
  'sinal-partido': 'Sinal partido',
});

export function applyHud2Theme(root, selected) {
  if (typeof selected === 'string' && Object.hasOwn(HUD2_THEMES, selected)) {
    root.dataset.hud2Theme = selected;
  } else {
    delete root.dataset.hud2Theme;
  }
}

// Usa somente rodada e lado, que já aparecem na faixa antiga.
export function combatRibbon({ round, side }) {
  return '<div class="osc-h2-turn"><span class="osc-h2-kicker">COMBATE</span>' +
    '<span class="osc-h2-round">RODADA ' + esc(round) + '</span>' +
    (side ? '<span class="osc-h2-side">' + esc(side) + '</span>' : '') + '</div>';
}
