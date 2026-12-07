// Screenshot presets behind ?shot=title|play|npc|end.
// Each preset drives the game through its own real functions (take, useItemOn,
// talkToBram, clickPrism, pullLever), so every frame is a state a real playthrough
// can reach — never a faked composition.
import { bramLine } from './dialogue.js';

function placeWren(wren, x, z, facingY) {
  wren.position.set(x, 0, z);
  wren.rotation.y = facingY;
}

export function applyShotPreset(name, game) {
  const { puzzles, inventory, ui, visuals, parts, hotspots, wren } = game;
  const f = puzzles.flags;

  // Every preset starts from a fresh talk with Bram (he hands over the watch).
  puzzles.talkToBram();

  if (name === 'title') {
    // Opening scene: oil can + watch in the inventory, Bram's first instruction.
    puzzles.take('oil');
    parts.oilCan.visible = false;
    hotspots.hideMarker('oil-can');
    placeWren(wren, 2.8, 2.6, -2.3);
    const [speaker, text] = bramLine({ ...f, talkCount: 1 });
    ui.showDialogueInstant(speaker, text);
    ui.setObjective('把油倒进灯塔的灯里。');
    return;
  }

  if (name === 'play') {
    // Mid-puzzle: lamp oiled, gull fed, chest open, lens in hand, Wren at the chest.
    puzzles.take('oil');
    parts.oilCan.visible = false;
    hotspots.hideMarker('oil-can');
    puzzles.useItemOn('lamp', 'oil');
    puzzles.take('fish');
    parts.fish.visible = false;
    hotspots.hideMarker('bucket');
    puzzles.useItemOn('gull', 'fish');
    puzzles.take('key');
    parts.key.visible = false;
    hotspots.hideMarker('key');
    puzzles.useItemOn('chest', 'key');
    puzzles.take('lens');
    parts.spareLens.visible = false;
    hotspots.hideMarker('chest');
    placeWren(wren, 3.0, 0.2, -Math.PI * 0.6);
    const [speaker, text] = bramLine(f);
    ui.showDialogueInstant(speaker, text);
    ui.setObjective('把备用透镜装到灯塔的灯上。');
    return;
  }

  if (name === 'npc') {
    // Talking to Bram with the lens fitted: one prism lit, fish + watch carried.
    puzzles.take('oil');
    parts.oilCan.visible = false;
    hotspots.hideMarker('oil-can');
    puzzles.useItemOn('lamp', 'oil');
    puzzles.take('fish');
    parts.fish.visible = false;
    hotspots.hideMarker('bucket');
    puzzles.useItemOn('gull', 'fish');
    puzzles.take('key');
    parts.key.visible = false;
    hotspots.hideMarker('key');
    puzzles.useItemOn('chest', 'key');
    puzzles.take('lens');
    parts.spareLens.visible = false;
    hotspots.hideMarker('chest');
    puzzles.useItemOn('lamp', 'lens');
    puzzles.take('shell');
    parts.shell.visible = false;
    hotspots.hideMarker('shell');
    puzzles.clickPrism('prism-north');
    placeWren(wren, -1.1, 2.4, 0.6);
    // Show Bram's line last: the prism click writes its own line, and the
    // NPC shot should show the keeper talking, not the prism.
    const [speaker, text] = bramLine(f);
    ui.showDialogueInstant(speaker, text);
    ui.setObjective('读桌上的航海日志，按顺序点亮三盏棱镜。');
    return;
  }

  if (name === 'end') {
    // The ending: everything solved, the beam sweeping, Wren at the lamp.
    puzzles.take('oil');
    parts.oilCan.visible = false;
    hotspots.hideMarker('oil-can');
    puzzles.useItemOn('lamp', 'oil');
    puzzles.take('fish');
    parts.fish.visible = false;
    hotspots.hideMarker('bucket');
    puzzles.useItemOn('gull', 'fish');
    puzzles.take('key');
    parts.key.visible = false;
    hotspots.hideMarker('key');
    puzzles.useItemOn('chest', 'key');
    puzzles.take('lens');
    parts.spareLens.visible = false;
    hotspots.hideMarker('chest');
    puzzles.useItemOn('lamp', 'lens');
    puzzles.clickPrism('prism-north');
    puzzles.clickPrism('prism-east');
    puzzles.clickPrism('prism-south');
    puzzles.pullLever();
    placeWren(wren, 1.4, 2.6, Math.PI);
    document.getElementById('dialogue').style.display = 'none';
    document.getElementById('ending-screen').style.display = 'flex';
    return;
  }
}
