// The puzzle chain: oil the lamp, feed the gull, unlock the chest, fit the lens,
// light the prisms in the logbook's order, pull the lever. One clear job: rules.
import { ACTION_LINES, bramLine, examineLine, objectiveFor } from './dialogue.js';

const PRISM_ORDER = ['prism-north', 'prism-east', 'prism-south'];

export class PuzzleEngine {
  constructor(world) {
    this.world = world;
    this.flags = {
      talkCount: 0,
      hasWatch: false,
      hasOil: false,
      lampOiled: false,
      hasFish: false,
      gullFed: false,
      hasKey: false,
      chestOpen: false,
      hasLens: false,
      hasShell: false,
      lensFitted: false,
      prismsLit: 0,
      ended: false,
    };
    this.prismProgress = 0;
  }

  get ended() {
    return this.flags.ended;
  }

  /** Talk to Bram: he remembers everything the player has done. */
  talkToBram() {
    const [speaker, text, objective] = bramLine(this.flags);
    const firstTalk = this.flags.talkCount === 0;
    this.flags.talkCount += 1;
    if (firstTalk && !this.flags.hasWatch) {
      this.flags.hasWatch = true;
      this.world.inventory.add('watch');
      this.world.ui.showToast('布拉姆把守夜人的怀表塞进你手里。');
    }
    this.world.ui.showDialogue(speaker, text);
    this.world.ui.setObjective(objective);
  }

  /** Look at a hotspot without using an item: a hint line. */
  examine(hotspotId) {
    const [speaker, text] = examineLine(hotspotId, this.flags);
    this.world.ui.showDialogue(speaker, text);
  }

  /** Pick up a loose item in the world. */
  take(itemId) {
    const { inventory, ui, sounds } = this.world;
    if (inventory.has(itemId)) return false;
    inventory.add(itemId);
    sounds.play('pickup');
    if (itemId === 'oil') {
      this.flags.hasOil = true;
      ui.showToast(ACTION_LINES.takeOil);
    } else if (itemId === 'fish') {
      this.flags.hasFish = true;
      ui.showToast(ACTION_LINES.takeFish);
    } else if (itemId === 'key') {
      this.flags.hasKey = true;
      ui.showToast(ACTION_LINES.takeKey);
    } else if (itemId === 'lens') {
      this.flags.hasLens = true;
      ui.showToast(ACTION_LINES.takeLens);
    } else if (itemId === 'shell') {
      this.flags.hasShell = true;
      ui.showToast('捡到了海螺——贴在耳边，能听见海的声音。');
    }
    ui.setObjective(objectiveFor(this.flags));
    return true;
  }

  /**
   * Use the selected inventory item on a hotspot.
   * Returns true when the combination did something.
   */
  useItemOn(hotspotId, itemId) {
    const { ui, sounds } = this.world;
    const f = this.flags;
    if (hotspotId === 'lamp' && itemId === 'oil' && !f.lampOiled) {
      this.world.inventory.remove('oil');
      f.lampOiled = true;
      sounds.play('use');
      this.world.visuals.oilLamp();
      ui.showDialogue('雀儿', ACTION_LINES.oilLamp);
      ui.setObjective(objectiveFor(f));
      return true;
    }
    if (hotspotId === 'gull' && itemId === 'fish' && !f.gullFed) {
      this.world.inventory.remove('fish');
      f.gullFed = true;
      sounds.play('gull');
      this.world.visuals.feedGull();
      ui.showDialogue('皮普', '嘎——！（它心满意足地把黄铜钥匙丢在窗台上。）');
      ui.showToast(ACTION_LINES.feedGull);
      ui.setObjective(objectiveFor(f));
      return true;
    }
    if (hotspotId === 'chest' && itemId === 'key' && !f.chestOpen) {
      this.world.inventory.remove('key');
      f.chestOpen = true;
      sounds.play('unlock');
      this.world.visuals.openChest();
      ui.showDialogue('雀儿', ACTION_LINES.openChest);
      ui.setObjective(objectiveFor(f));
      return true;
    }
    if (hotspotId === 'lamp' && itemId === 'lens' && !f.lensFitted) {
      if (!f.lampOiled) {
        ui.showDialogue('雀儿', '灯芯还是干的——先给灯上油，透镜装上去才有意义。');
        sounds.play('error');
        return true;
      }
      this.world.inventory.remove('lens');
      f.lensFitted = true;
      sounds.play('use');
      this.world.visuals.fitLens();
      ui.showDialogue('雀儿', ACTION_LINES.fitLens);
      ui.setObjective(objectiveFor(f));
      return true;
    }
    // A combination that means nothing: say so plainly, never silently.
    sounds.play('error');
    ui.showDialogue('雀儿', '这样用不上。');
    return false;
  }

  /** Click a coloured prism on the lamp cage. */
  clickPrism(prismId) {
    const { ui, sounds } = this.world;
    const f = this.flags;
    if (!f.lensFitted) {
      ui.showDialogue('雀儿', '透镜还没装好，棱镜是暗的。先把备用透镜装上去。');
      return;
    }
    if (f.prismsLit === 3) {
      ui.showDialogue('雀儿', '三盏棱镜都亮了，只差拉下灯座边的拉杆。');
      return;
    }
    if (prismId === PRISM_ORDER[this.prismProgress]) {
      this.prismProgress += 1;
      f.prismsLit = this.prismProgress;
      sounds.play('use');
      this.world.visuals.lightPrism(prismId, this.prismProgress);
      if (this.prismProgress === 3) {
        ui.showDialogue('雀儿', ACTION_LINES.prismsDone);
      } else {
        ui.showDialogue('雀儿', ACTION_LINES.prismGood);
      }
      ui.setObjective(objectiveFor(f));
    } else {
      this.prismProgress = 0;
      f.prismsLit = 0;
      sounds.play('error');
      this.world.visuals.resetPrisms();
      ui.showDialogue('布拉姆', ACTION_LINES.prismWrong);
    }
  }

  /** Pull the lever on the lamp pedestal: the ending. */
  pullLever() {
    const { ui, sounds } = this.world;
    const f = this.flags;
    if (f.ended) return;
    if (f.prismsLit < 3) {
      ui.showDialogue('雀儿', '拉杆纹丝不动——得先把三盏棱镜按顺序点亮。');
      sounds.play('error');
      return;
    }
    f.ended = true;
    sounds.play('beam');
    this.world.visuals.lightBeam();
    ui.showDialogue('雀儿', ACTION_LINES.pullLever);
    ui.setObjective(objectiveFor(f));
    setTimeout(() => this.world.ui.showEnding(), 1400);
  }
}
