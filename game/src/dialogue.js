// Every line of dialogue. Bram remembers what the player has done: his greeting
// changes with the flags, so talking to him twice is never the same twice.

/** Bram's lines, chosen by progress. Each entry: [speaker, text, objective]. */
export function bramLine(flags) {
  if (flags.ended) {
    return ['布拉姆', '哈哈，听见了吗？船在鸣笛。三十年了，我第一次能坐下来看自己的灯亮着。去吧，孩子，今晚的海是你的。', '灯亮了。故事讲完了——可以再玩一次，或截几张图留念。'];
  }
  if (flags.prismsLit === 3) {
    return ['布拉姆', '三盏棱镜都亮了！就差最后一步——拉下灯座边的拉杆。拉下去，整片海都会看见我们。', '拉下灯座旁的拉杆，点亮灯塔。'];
  }
  if (flags.lensFitted) {
    return ['布拉姆', '新透镜装上了，好孩子。可是光还是散的——去读桌上的航海日志，上面写着点亮棱镜的顺序。红、琥珀、绿，各有各的方位。', '读桌上的航海日志，按顺序点亮三盏棱镜。'];
  }
  if (flags.chestOpen) {
    return ['布拉姆', '箱子开了？备用透镜就在里面，拿上它，装到灯上去。轻点拿，那块玻璃比我的命还老。', '把备用透镜装到灯塔的灯上。'];
  }
  if (flags.gullFed) {
    return ['布拉姆', '皮普把钥匙还你了？那只贼鸥，鱼一到嘴就什么都肯给。钥匙开的是墙角那只海箱——备用透镜在里面。', '用黄铜钥匙打开海箱。'];
  }
  if (flags.lampOiled) {
    return ['布拉姆', '灯芯喝上油了，可惜光还是出不来——透镜裂了。备用透镜锁在海箱里，钥匙嘛……被皮普那只贼鸥叼走了。你喂它一条鱼试试。', '喂海鸥皮普一条鱼，拿回黄铜钥匙。'];
  }
  if (flags.hasOil) {
    return ['布拉姆', '油壶拿到了？好，倒进灯座里。灯三十年没断过油，今晚也不能断。', '把油倒进灯塔的灯里。'];
  }
  if (flags.talkCount === 0) {
    return ['布拉姆', '雾要来了，灯却灭了。孩子，今晚我把灯塔交给你——先去工作台上拿油壶，灯芯干得冒烟了。', '从工作台上拿油壶。'];
  }
  return ['布拉姆', '别慌，一步一步来：油壶在工作台上，鱼在门边的木桶里，皮普在窗台上。灯塔的规矩就是这样，急不得。', '从工作台上拿油壶。'];
}

/** Wren's examine lines for hotspots, by progress. */
export function examineLine(hotspotId, flags) {
  switch (hotspotId) {
    case 'lamp':
      if (flags.ended) return ['雀儿', '光束划破了雾海。这盏灯现在是我的了。'];
      if (flags.prismsLit === 3) return ['雀儿', '棱镜全亮了，只差拉下灯座边的拉杆。'];
      if (flags.lensFitted) return ['雀儿', '新透镜装好了，但光还是散的。得按日志的顺序点亮三盏棱镜。'];
      if (flags.lampOiled) return ['雀儿', '灯芯有了油，可透镜裂了一道缝——光从裂缝里漏出去了。'];
      return ['雀儿', '灯塔的心脏。灯芯干透了，透镜上还有一道裂缝。先得给它上油。'];
    case 'workbench':
      return ['雀儿', '布拉姆的工作台：油壶、抹布、一把旧扳手。油壶还在老地方。'];
    case 'chest':
      if (flags.chestOpen) return ['雀儿', '海箱开着，备用透镜在里面闪着冷光。'];
      if (flags.hasKey) return ['雀儿', '海箱上了锁。黄铜钥匙应该能打开它。'];
      return ['雀儿', '一只上了锁的海箱，铜锁锈住了。备用透镜大概就锁在里面。'];
    case 'bucket':
      if (flags.hasFish) return ['雀儿', '木桶空了，鱼已经喂给皮普了。'];
      return ['雀儿', '门边的木桶里有一条银亮亮的鱼——皮普最爱吃这个。'];
    case 'logbook':
      return ['雀儿', '航海日志上布拉姆的字迹：“点灯的规矩：先北方红，再东方琥珀，最后南方绿。错了就重来。”'];
    case 'gull':
      if (flags.gullFed) return ['雀儿', '皮普吃饱了，正在窗台上梳理羽毛，钥匙已经还给我了。'];
      return ['雀儿', '贼鸥皮普蹲在窗台上，嘴里叼着一把黄铜钥匙——它就爱收集亮闪闪的东西。'];
    case 'bram':
      return ['雀儿', '布拉姆守了这座灯塔三十年，今晚他把灯交给了我。'];
    default:
      return ['雀儿', '……'];
  }
}

/** Short toast lines for successful actions. */
export const ACTION_LINES = {
  takeOil: '拿到了油壶。',
  takeFish: '拿到了银鱼。',
  oilLamp: '油倒进了灯座，灯芯慢慢亮了起来——可惜透镜裂了。',
  feedGull: '皮普一口吞下银鱼，心满意足地把黄铜钥匙丢了下来。',
  takeKey: '拿到了黄铜钥匙。',
  openChest: '海箱开了！备用透镜躺在里面。',
  takeLens: '拿到了备用透镜。',
  fitLens: '新透镜卡进了灯座，严丝合缝。',
  prismGood: '棱镜亮了！',
  prismWrong: '顺序错了——棱镜暗了下去。日志上说：先北方红，再东方琥珀，最后南方绿。',
  prismsDone: '三盏棱镜同时亮起，整座灯室被染成了暖金色！',
  pullLever: '拉杆拉下——',
};

/** Objective banner text for each stage. */
export function objectiveFor(flags) {
  if (flags.ended) return '灯亮了。故事讲完了——可以再玩一次。';
  if (flags.prismsLit === 3) return '拉下灯座旁的拉杆，点亮灯塔。';
  if (flags.lensFitted) return '读桌上的航海日志，按顺序点亮三盏棱镜。';
  if (flags.chestOpen) return '把备用透镜装到灯塔的灯上。';
  if (flags.gullFed) return '用黄铜钥匙打开海箱。';
  if (flags.lampOiled) return '喂海鸥皮普一条鱼，拿回黄铜钥匙。';
  if (flags.hasOil) return '把油倒进灯塔的灯里。';
  return '从工作台上拿油壶。';
}
