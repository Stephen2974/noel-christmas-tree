export type Keepsake = {
  name: string
  line: string
  card?: { picture: number; scene: string; message: string[] }
}

export const keepsakes: Keepsake[] = [
  { name: '围巾小熊', line: '我不在的时候，抱紧它。\n它替我练习了好久，怎样抱你最暖。' },
  {
    name: '初雪水晶球',
    line: '轻点水晶球，给小屋下一场雪。',
    card: {
      picture: 0,
      scene: '松林里亮着灯的木屋',
      message: [
        '如果有一天，我们住进这座小木屋，',
        '我想把两双拖鞋并排放在壁炉前。',
        '窗外下整夜的雪，我们就听整夜的歌。',
      ],
    },
  },
  { name: '月光怀表', line: '表针走过十二点。\n喜欢你这件事，又多了一天。' },
  {
    name: '一双红手套',
    line: '想把整个冬天的暖意，都留在你的手心。',
    card: {
      picture: 1,
      scene: '夕阳下擦肩而过的红色缆车',
      message: [
        '想和你坐最后一班缆车，',
        '把落日从山顶一直看到山脚。',
        '如果手冷，就把它放进我的口袋。',
      ],
    },
  },
  {
    name: '冬日玫瑰',
    line: '给你一朵，舍不得睡去的春天。',
    card: {
      picture: 2,
      scene: '巴黎窗边的红玫瑰与烛光',
      message: [
        '经过花店时，橱窗里只剩一朵玫瑰。',
        '我想，今天既没有纪念日，也没有约会，',
        '正好让你知道，平常的日子我也惦记你。',
      ],
    },
  },
  { name: '双份热可可', line: '棉花糖多放了两颗。\n等你喝到最后一口，还是甜的。' },
  {
    name: '抱心小兔',
    line: '它有一颗小小的心，和一个大大的愿望。',
    card: {
      picture: 3,
      scene: '两只小兔依偎在雪地里看流星',
      message: [
        '刚才有一颗星星落下去，',
        '我忙着指给你看，忘记了许愿。',
        '后来才发现，想许的愿就坐在身边。',
      ],
    },
  },
  { name: '心门钥匙', line: '给你留了一把钥匙。\n想我的时候，不用敲门。' },
  {
    name: '白色冰鞋',
    line: '这是一张去冰湖的双人邀请。',
    card: {
      picture: 4,
      scene: '冬夜里牵手滑冰的两个人',
      message: [
        '我一直没有告诉你，',
        '那天在冰场，我明明已经学会了转弯，',
        '却还是想牵着你的手，再多绕一圈。',
      ],
    },
  },
  { name: '蜡封情书', line: '写到最后才发现，\n每一行的开头，都是你的名字。' },
  {
    name: '旋转木马八音盒',
    line: '轻点八音盒，听一首为你写的圆舞曲。',
    card: {
      picture: 5,
      scene: '金色灯火下的旋转木马',
      message: [
        '小时候最期待旋转木马转到最高处。',
        '现在最喜欢的，是每绕完一圈，',
        '又能在人群里，看见你朝我挥手。',
      ],
    },
  },
  { name: '远道而来的小企鹅', line: '它走了很远的路，只为送来一句话。\n今年的圣诞节，有你真好。' },
]
export const key = 'noel.winter-keepsakes.v1'
export function restore(saved: string | null) {
  const collected = new Set<number>()
  try {
    const found = JSON.parse(saved ?? '[]')
    if (Array.isArray(found))
      for (const id of found) {
        if (Number.isInteger(id) && id >= 0 && id < keepsakes.length) collected.add(id)
      }
  } catch {
    /* A damaged entry should not block the tree. */
  }
  return collected
}
