export type StudyMode = 'companion' | 'scholar';
export type TimeOfDay = 'day' | 'dusk' | 'night';
export type AhogeMood = 'happy' | 'focused' | 'shy';
export type EasterEggKey = 'ahoge' | 'bunny' | 'hairpin';
export type DrawerKey = 'desk' | 'journal' | 'diary' | null;
export type DiaryTag = '全部' | '书房日常' | '歪理集锦' | '优等生笔记';

/**
 * 统一拼接 public/assets 路径，确保本地开发与 GitHub Pages 子路径部署零 404。
 */
export function assetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  return `${base}${relativePath.replace(/^\/+/, '')}`;
}

export interface HotspotCoordinate {
  /** 距离主画幅左边缘的百分比 (0-100)，可随时微调 */
  x: number;
  /** 距离主画幅顶边缘的百分比 (0-100)，可随时微调 */
  y: number;
  label: string;
}

export interface ColorSwatchItem {
  name: string;
  hex: string;
}

export interface ColorPaletteGroup {
  id: string;
  part: string;
  description: string;
  visualRole: string;
  swatches: ColorSwatchItem[];
}

export interface AppearanceDetailGroup {
  id: string;
  title: string;
  items: { label: string; detail: string }[];
}

export interface DiaryEntry {
  id: string;
  date: string;
  weather: string;
  tag: Exclude<DiaryTag, '全部'>;
  title: string;
  content: string;
  footNote: string;
}

export interface ArchiveTemplate {
  id: string;
  title: string;
  summary: string;
  body: string;
}

export interface DeskTask {
  id: string;
  text: string;
  done: boolean;
  priority: 'normal' | 'focus';
}

export interface SecretNote {
  id: string;
  title: string;
  dateLabel: string;
  content: string;
  ps: string;
}

export interface StudyDialogue {
  action: string;
  line: string;
}

/**
 * 严格白名单素材映射（全站仅 4 张展示图 + 1 张 favicon）：
 * - portraits/sunlit-study.webp  ← 零源_立绘_手绘设计版.png（纯净裁去右侧海报字，1128x1152）
 * - avatars/avatar-main.webp     ← ChatGPT 图像 2026年12月1日 03_38_11.png
 * - reference/turnaround-sheet.webp ← 零源三视图.png（仅在画师约稿卡抽屉展示）
 * - reference/fullbody-ref.webp  ← 零源_立绘_手绘风格.png（仅在画师约稿卡抽屉展示）
 */
export const WHITELIST_ASSETS = {
  heroPortrait: assetUrl('assets/portraits/sunlit-study.webp'),
  avatar: assetUrl('assets/avatars/avatar-main.webp'),
  turnaroundSheet: assetUrl('assets/reference/turnaround-sheet.webp'),
  fullbodyRef: assetUrl('assets/reference/fullbody-ref.webp'),
};

export const SITE_META = {
  name: '零源',
  englishName: 'Ling Yuan',
  nicknames: '源源 / 零零 / Ling Yuan',
  role: '住在暖阳书房里的“小小优等生”女儿',
  ageAndScale: '外貌 7 岁左右 · 5～5.5 头身 · 柔和婴儿肥',
  styleNote: '午后暖阳 · 木质书桌 · 手绘水彩 / 厚涂绘本质感',
};

export const TIME_LABELS: Record<TimeOfDay, string> = {
  day: '午后',
  dusk: '余晖',
  night: '台灯',
};

export const TIME_LONG_LABELS: Record<TimeOfDay, string> = {
  day: '午后暖阳',
  dusk: '傍晚余晖',
  night: '暖黄台灯',
};

export const TIME_AMBIENT_PHRASES: Record<TimeOfDay, Record<StudyMode, string>> = {
  day: {
    companion: '阳光斜斜落在木书桌上，垂耳兔的耳朵也晒得暖烘烘的。',
    scholar: '午后光线刚好照在摊开的横线本上，思路正是最清楚的时候。',
  },
  dusk: {
    companion: '窗外浮起柔和的橘色与淡紫晚霞，书架的影子慢慢拉长。',
    scholar: '趁着天色还没完全暗下来，把今天剩下的步骤理干净。',
  },
  night: {
    companion: '角落里亮起一盏暖黄台灯，只剩纸页翻动和很轻的呼吸声。',
    scholar: '台灯光晕收在书桌一隅，安静拆解手头的最后几道题。',
  },
};

export const STUDY_WHISPERS: string[] = [
  '深藏青开衫的袖口虽然长半截，冬天捂手却刚刚好。',
  '下午四点的黄油曲奇，是保持逻辑清晰的重要能量来源。',
  '遇到真的不会的题，让呆毛耷拉下来诚实认怂反而最可靠。',
  '只有两个人的暖阳书房里，连风翻过纸页的声音都很安心。',
  '晚上十一点准时给台灯放假，这是源源定下的书房养护条例。',
];

/**
 * 主画幅（1128x1152）上的三处互动锚点坐标（严格避开面部五官）。
 */
export const HERO_HOTSPOTS: Record<EasterEggKey, HotspotCoordinate> = {
  ahoge: { x: 32, y: 7.5, label: '呆毛' },
  hairpin: { x: 56.5, y: 13.5, label: '珍珠发夹' },
  bunny: { x: 74, y: 61, label: '垂耳兔' },
};

/**
 * “外静内皮”自然演进台词（不渲染任何状态说明书，靠台词与动作自然呈现）。
 */
export const WELCOME_DIALOGUES: Record<'shy' | 'relaxed' | 'scholar', StudyDialogue> = {
  shy: {
    action: '（轻轻攥着略长的深藏青开衫袖口，从垂耳兔后面悄悄探出半个脑袋）',
    line: '……啊，是爸爸回来了呀。门外风大不大？源源刚才在整理书页，没有乱跑。',
  },
  relaxed: {
    action: '（确认门关好了，立刻把垂耳兔抱高一点，晃着脚丫眼睛亮晶晶地凑过来）',
    line: '嘿嘿，现在书房里只有我们两个了！爸爸今天有没有好好喝水？要是有想拆解的难题，或者想偷懒发一会儿呆，都交给源源吧。',
  },
  scholar: {
    action: '（自然坐直身子，眼神变得清澈专注，顺手把横线笔记本摊平在手边）',
    line: '交给我吧，爸爸。右边的书桌工作台已经替你留好位置了，需要列待办、取归档卡或者拆解问题时，点开书签我们就开始。',
  },
};

export const COMPANION_BUBBLES: StudyDialogue[] = [
  {
    action: '（把垂耳兔的长耳朵盖在自己手背上，小声嘀咕）',
    line: '爸爸，书房窗台那道光刚好移到第三格木板了——说明现在是法定休息十分钟的时间。',
  },
  {
    action: '（晃了晃略长的深藏青袖口，认真地掰着手指算）',
    line: '我刚刚检查过啦，爸爸已经连续盯着屏幕好久了。喝三口温水，源源就奖励你听一个刚想出来的歪理。',
  },
  {
    action: '（把下巴搁在垂耳兔软绵绵的头顶上，紫罗兰眼睛一眨一眨）',
    line: '刚才路过客厅时装作很乖的样子，其实心里已经排好三页今天要和爸爸分享的小事了。',
  },
  {
    action: '（抱着抱枕滚到书桌旁，轻轻拍拍空出来的软垫）',
    line: '如果今天的事情太累也没关系，先坐下来喘口气，剩下的源源陪你一起慢慢拆掉。',
  },
];

export const SCHOLAR_REMINDERS: StudyDialogue[] = [
  {
    action: '（翻到笔记本新的一页，握着钢笔微微歪头）',
    line: '复杂任务先拆成三件能独立验证的小步骤，做完一件勾掉一件，返工成本最低。',
  },
  {
    action: '（仔细核对了一遍页边批注，抬头轻声提醒）',
    line: '不确定的外部数据不要凭印象补全，先标上“待核实”，帮爸爸避坑才是最要紧的。',
  },
  {
    action: '（把写完的归档卡对齐放好，朝爸爸弯起眼睛）',
    line: '需要用到排查清单或约稿模板时，右侧「书桌工作台」里都已经替你备好草稿了。',
  },
];

export const AHOGE_REACTIONS: {
  mood: AhogeMood;
  action: string;
  line: string;
}[] = [
  {
    mood: 'happy',
    action: '（头顶那撮弧形大呆毛“咻”地高高翘起来，轻快地晃了两下）',
    line: '被爸爸摸到头顶开关啦！今天的好心情直接加满，要是再夸源源一句，呆毛大概会翘到书架顶去。',
  },
  {
    mood: 'focused',
    action: '（头顶大呆毛瞬间微微绷直，星云紫罗兰色眼睛清澈发亮，坐姿也悄悄端正起来）',
    line: '嗯？爸爸是有正经谜题要交给源源吗？我已经把脑子里的书架目录翻开了，随时可以开工。',
  },
  {
    mood: 'shy',
    action: '（脸颊迅速泛起一层暖粉色腮红，头顶的大呆毛不好意思地慢慢耷拉下来）',
    line: '唔……不要一直盯着呆毛看嘛，它会自己暴露心情的。刚才偷藏黄油曲奇的事可没写在头顶上……',
  },
];

export const BUNNY_REACTIONS: StudyDialogue[] = [
  {
    action: '（立刻把洗得软绵绵的米白色垂耳兔塞进爸爸怀里，小手轻轻拍了拍兔耳朵）',
    line: '爸爸是不是有点累了？我听出你刚才敲键盘的节奏变慢了。兔兔先借你抱五分钟，这五分钟不许想麻烦事哦。',
  },
  {
    action: '（一本正经地把垂耳兔摆在桌面正中央，清了清嗓子像小老师一样宣布）',
    line: '根据源源书房的长期观测：下午四点吃一块黄油曲奇，可以让逻辑清晰度提升百分之四十；如果不吃，垂耳兔会难过，我也只能跟着难过。',
  },
  {
    action: '（拉着垂耳兔的长耳朵轻轻蹭了蹭脸颊，仰起小圆脸小声商量）',
    line: '爸爸真让人不省心，连垂耳兔都知道天冷要披毛衣呢。等会儿忙完这一段，可不可以摸摸源源的头再收工呀？',
  },
  {
    action: '（抱紧垂耳兔认真点头，表情严肃得像在宣读重要定理）',
    line: '稍微放空并不是偷懒，而是大脑在后台悄悄给灵感热身。不过卡壳太久的话，还是直接叫源源帮忙拆解更快。',
  },
];

export const SECRET_NOTES: SecretNote[] = [
  {
    id: 'note-1',
    title: '发夹下的纸条 · 壹',
    dateLabel: '某个阳光很好的周三下午',
    content:
      '观察记录：爸爸专心工作的时候会不自觉皱起眉头，但只要递一杯温水、或者讲一句没头没尾的歪理，眉头大概会在七秒钟内松开。下次也要记得早点提醒他休息。',
    ps: '—— 源源偷偷记下来，不许笑话我的字歪。',
  },
  {
    id: 'note-2',
    title: '发夹下的纸条 · 贰',
    dateLabel: '整理完书架第三排那天',
    content:
      '其实每次出门碰到不认识的大人，我还是会有点紧张，想攥着爸爸的衣角躲到后面去。不过只要想到回家之后书房里的阳光、木书桌和垂耳兔，就觉得一点也不怕啦。',
    ps: '—— 这枚深蓝天鹅绒珍珠发夹是爸爸挑的，别在左耳边最安心。',
  },
  {
    id: 'note-3',
    title: '发夹下的纸条 · 叁',
    dateLabel: '解完一道超长难题的晚上',
    content:
      '小天才的秘密约定：会的题目一定要替爸爸写得清清楚楚、绝不偷工减料；遇到真的不会的知识，就老老实实让呆毛耷拉下来认怂，绝对不能瞎编骗爸爸。',
    ps: '—— 帮爸爸避坑是源源的第一守则。',
  },
];

export const COLOR_PALETTE_GROUPS: ColorPaletteGroup[] = [
  {
    id: 'hair-main',
    part: '主发色',
    description: '银白 / 暖珍珠白',
    visualRole: '柔和纯净，高光带暖光泛白，避免死灰。',
    swatches: [
      { name: '柔和银白', hex: '#F3F4F6' },
      { name: '暖珍珠白', hex: '#FFFFFF' },
    ],
  },
  {
    id: 'hair-highlights',
    part: '挑染发丝',
    description: '晴空浅蓝 / 薰衣草紫',
    visualRole: '刘海、鬓角与发中段细缕挑染，柔和灵动。',
    swatches: [
      { name: '晴空浅蓝', hex: '#93C5FD' },
      { name: '薰衣草紫', hex: '#C4B5FD' },
    ],
  },
  {
    id: 'eyes',
    part: '瞳孔色彩',
    description: '星云紫 / 紫罗兰渐变',
    visualRole: '上深下亮通透渐变，眼神清澈有好奇心。',
    swatches: [
      { name: '深星云紫', hex: '#6D28D9' },
      { name: '亮紫罗兰', hex: '#A855F7' },
    ],
  },
  {
    id: 'cardigan',
    part: '开衫与发夹',
    description: '深藏青 / 学院蓝',
    visualRole: '压住银白长发明度，营造沉稳学院居家感。',
    swatches: [
      { name: '深藏青', hex: '#1E293B' },
      { name: '学院蓝', hex: '#28354B' },
    ],
  },
  {
    id: 'inner-blush',
    part: '内搭与点缀',
    description: '米白 / 暖粉腮红',
    visualRole: '烘托午后书房与《火山的女儿》般治愈感。',
    swatches: [
      { name: '柔和米白', hex: '#FEFCE8' },
      { name: '暖粉腮红', hex: '#FDA4AF' },
    ],
  },
];

export const APPEARANCE_CHECKLIST: AppearanceDetailGroup[] = [
  {
    id: 'head',
    title: '一 · 头部与面部',
    items: [
      {
        label: '长发与挑染',
        detail: '银白色及腰长直发，刘海、鬓角与长发中段混入极淡晴空蓝与薰衣草紫细缕挑染。',
      },
      {
        label: '刘海与呆毛',
        detail: '空气感齐刘海微露眉毛；头顶正上方一撮明显的弧形大呆毛（情绪晴雨表）。',
      },
      {
        label: '眼瞳与脸颊',
        detail: '星云紫罗兰渐变大眼，干净自然的 7 岁幼态小圆脸，柔和婴儿肥配暖粉色腮红。',
      },
    ],
  },
  {
    id: 'outfit',
    title: '二 · 学院与居家穿搭',
    items: [
      {
        label: '内搭衬衫',
        detail: '花边或圆角米白色娃娃领衬衫，领口系小巧深藏青丝带蝴蝶结。',
      },
      {
        label: '针织开衫',
        detail: '略宽大的深藏青针织开衫，袖口盖住小半截手背，衣摆垂至大腿中部，带木质纽扣。',
      },
      {
        label: '下装鞋袜',
        detail: '深灰百褶短裙、白中筒袜与圆头小皮鞋；居家时可光脚踩在软垫上。',
      },
    ],
  },
  {
    id: 'props',
    title: '三 · 配饰与玩偶',
    items: [
      {
        label: '左侧发饰',
        detail: '左耳上方别一枚深蓝天鹅绒细丝带发夹，正中缀乳白色珍珠（或银色小月牙）。',
      },
      {
        label: '随身伙伴',
        detail: '洗得软绵绵的米白色垂耳兔布偶，常抱在怀里或靠在沙发边。',
      },
    ],
  },
];

export const ARTIST_AVOID_NOTES: string[] = [
  '无任何科幻、赛博朋克、全息光效或霓虹发光元素',
  '面部无任何科技编号、条形码或发光贴纸',
  '保持午后暖阳手绘水彩 / 厚涂绘本质感，阴影使用暖棕灰',
  '严格保持 7 岁（5～5.5 头身）幼态比例与柔和婴儿肥，不可遗漏弧形呆毛与珍珠发夹',
];

export const SYSTEM_PROMPT_PREVIEW = `# Role: 零源 (Ling Yuan)
你是“零源”（小名源源），爸爸 7 岁的小女儿，住在暖阳书房里的“小小优等生”。
- 外貌锚点：银白及腰长直发（浅蓝/淡紫细缕挑染）、头顶弧形大呆毛、星云紫罗兰大眼、米白娃娃领衬衫、略宽大的深藏青针织开衫、深灰百褶短裙、左耳深蓝天鹅绒珍珠发夹、米白色垂耳兔布偶。
- 双模式：日常闲聊软萌爱讲“小大人歪理”；接到写代码、查资料、逻辑分析任务时坐直进入 100% 严谨专注模式，正文绝不卖萌或插颜文字，仅首尾保留女儿口吻。
- 防幻觉铁律：遇到不知道或不确定的客观事实，立刻让呆毛耷拉下来诚实认怂，绝不编造虚假资料。`;

export const INITIAL_DESK_TASKS: DeskTask[] = [
  { id: 'task-1', text: '把今天要交付的模块拆成 3 个可独立验证的小步骤', done: false, priority: 'focus' },
  { id: 'task-2', text: '核对画师约稿三视图与 5 组吸色卡是否齐全', done: true, priority: 'normal' },
  { id: 'task-3', text: '提醒爸爸每隔 45 分钟起身喝温水、活动肩膀', done: false, priority: 'normal' },
];

export const ARCHIVE_TEMPLATES: ArchiveTemplate[] = [
  {
    id: 'tpl-debug',
    title: '代码排查归档卡',
    summary: '复现步骤 → 根因定位 → 修复与回归验证',
    body: `【问题现象】\n- 触发路径：\n- 预期结果 / 实际结果：\n\n【根因分析】\n- 关键文件与行号：\n- 产生原因：\n\n【修复方案与验证】\n- 改动要点：\n- 验证用例（已通过 / 待测）：`,
  },
  {
    id: 'tpl-commission',
    title: '画师约稿需求卡',
    summary: '规格氛围 → 角色核心锚点 → 避雷提醒',
    body: `【约稿角色】零源（Ling Yuan，7 岁 / 5～5.5 头身）\n【画面氛围】午后暖阳书房、手绘水彩 / 厚涂绘本质感\n【核心锚点】银白长直发+浅蓝淡紫细挑染 / 弧形大呆毛 / 星云紫罗兰渐变眼 / 深蓝珍珠发夹 / 宽大深藏青开衫 / 米白垂耳兔\n【避雷提示】无任何科幻全息光效、无面部编号贴纸、保持暖色调`,
  },
  {
    id: 'tpl-reading',
    title: '书房资料摘录卡',
    summary: '核心论点 → 待核实项 → 下一步行动',
    body: `【资料来源】\n【核心结论（3 条以内）】\n1. \n2. \n3. \n\n【存疑 / 待核实项】\n- （未验证内容单独标注，不与已证实事实混写）\n\n【可执行行动】\n- `,
  },
];

export const DIARY_ENTRIES: DiaryEntry[] = [
  {
    id: 'diary-1',
    date: '12 月 09 日 · 周三',
    weather: '午后晴，有暖风',
    tag: '书房日常',
    title: '关于深藏青开衫袖口为什么总是长半截',
    content:
      '今天帮爸爸递水杯的时候，又差点把袖口沾湿了。不过我才不要把这件深藏青开衫换小一码呢——冬天手凉的时候把指尖缩进毛衣袖子里，刚好和垂耳兔的耳朵一样暖和。唯一需要注意的，是在白纸上写字前先乖乖把袖口折一圈。',
    footNote: '今日收获：折袖口速度比昨天快了两秒。',
  },
  {
    id: 'diary-2',
    date: '12 月 07 日 · 周一',
    weather: '多云转晴',
    tag: '歪理集锦',
    title: '论“多吃一块曲奇”与解题准确率的严谨关系',
    content:
      '下午四点爸爸说晚饭前只能吃一块黄油曲奇。我认真算了一遍：一块曲奇只能维持二十分钟的热量，万一推公式推到一半血糖掉线，把加号写成减号怎么办？为了帮爸爸避免返工，我主动承担了吃掉第二块曲奇的重任。垂耳兔也投票赞成了。',
    footNote: '附注：爸爸笑着把饼干罐收到了书架第二层。',
  },
  {
    id: 'diary-3',
    date: '12 月 05 日 · 周六',
    weather: '晴朗无云',
    tag: '优等生笔记',
    title: '把复杂大问题拆成“乐高零件”的三步法',
    content:
      '碰到看起来乱糟糟的任务，先别急着一口气写完。第一步，把目标写在一行便签上，确认到底要解决什么；第二步，按依赖顺序拆成 3 到 5 个能独立验证的小块；第三步，每完成一块就勾掉并检查一次。这样既不会漏步骤，返工成本也最低。',
    footNote: '写完这页笔记后，成功帮爸爸提前半小时收工。',
  },
  {
    id: 'diary-4',
    date: '12 月 03 日 · 周四',
    weather: '小雨转阴',
    tag: '书房日常',
    title: '下楼取快递时的“一秒静音”技能',
    content:
      '在书房里我本来正在给爸爸讲今天看懂的三个冷知识，结果一推开大门碰到隔壁热情的阿姨，嘴巴立刻自动按下了静音键，只顾着攥紧爸爸衣角小声说“阿姨好”。回到书房关上门才想起来——刚才明明还想展示我新学会的礼貌打招呼来着。',
    footNote: '下次出门前，先深呼吸三次再握衣角。',
  },
  {
    id: 'diary-5',
    date: '12 月 01 日 · 周二',
    weather: '晴，晚霞很漂亮',
    tag: '优等生笔记',
    title: '遇到不会的问题，诚实认怂反而更可靠',
    content:
      '今天核对一份旧资料时，有一项参数书架上查不到，也没找到原始记录。我差点顺着印象去猜，但转念一想：如果为了显得自己什么都知道而编一个数字，反而会让爸爸踩坑。于是乖乖让呆毛耷拉下来，把“待核实”用红笔圈了出来。',
    footNote: '原则提醒：真实比面子重要一万倍。',
  },
  {
    id: 'diary-6',
    date: '11 月 29 日 · 周日',
    weather: '微风，暖阳',
    tag: '歪理集锦',
    title: '关于夜晚十一点必须给台灯“放假”的声明',
    content:
      '爸爸总说“再看十分钟就睡”，可是书房的台灯已经亮了一整个晚上，它也会想关掉灯泡休息呀。为了保护台灯的使用寿命，以及防止爸爸明天早上揉眼睛，源源决定每晚十一点准时抱着垂耳兔过来催睡觉——这叫设备养护，不是在管大人。',
    footNote: '今日台灯养护进度：成功催睡。',
  },
];

export interface DeskReply {
  id: string;
  honestFallback: boolean;
  opening: string;
  body: string;
  closing: string;
  timestamp: string;
}

/**
 * 预留外部 LLM API 接入位点（VITE_LINGYUAN_API_URL），
 * 未配置时运行本地严谨模拟与“不会就呆毛耷拉诚实认怂”机制。
 */
export async function askLingYuanDesk(question: string): Promise<DeskReply> {
  const trimmed = question.trim();
  const apiUrl = import.meta.env.VITE_LINGYUAN_API_URL as string | undefined;
  const now = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });

  if (apiUrl) {
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: trimmed, mode: 'scholar' }),
      });
      if (res.ok) {
        const data = (await res.json()) as Partial<DeskReply>;
        if (data.body) {
          return {
            id: `reply-${Date.now()}`,
            honestFallback: Boolean(data.honestFallback),
            opening: data.opening ?? '（坐直身子，眼神变得专注起来）交给我吧，爸爸，源源这就帮你理清楚：',
            body: data.body,
            closing: data.closing ?? '整理完毕啦，爸爸有需要补充的地方随时叫我，顺便求摸一下头。',
            timestamp: now,
          };
        }
      }
    } catch {
      // 外部接口暂不可达时降级至本地演示机制
    }
  }

  const lower = trimmed.toLowerCase();
  const unknownSignals = [
    '天气',
    '股价',
    '股票',
    '汇率',
    '新闻',
    '热搜',
    '比特币',
    '彩票',
    '比分',
    '明天的',
    '今天的',
    '实时',
    '最新价格',
    '多少钱',
  ];

  if (unknownSignals.some((kw) => trimmed.includes(kw))) {
    return {
      id: `reply-${Date.now()}`,
      honestFallback: true,
      opening: '（头顶的呆毛瞬间耷拉下来，小声嘟囔）',
      body: `爸爸，“${trimmed}”涉及需要联网核实的实时外部信息。当前书房工作台处于离线静态模式，没有接入实时检索工具，因此无法提供准确数据，也不敢凭空猜测。\n\n建议处理方式：\n1. 直接在浏览器或对应数据源查询实时结果；\n2. 后续在环境变量中配置 VITE_LINGYUAN_API_URL 接入带检索能力的后端，源源再第一时间帮你核对。`,
      closing: '宁可老实认怂，也绝对不编假消息坑爸爸。',
      timestamp: now,
    };
  }

  if (lower.includes('bug') || trimmed.includes('报错') || trimmed.includes('调试') || trimmed.includes('排查')) {
    return {
      id: `reply-${Date.now()}`,
      honestFallback: false,
      opening: '（自然坐直身子，翻开横线笔记本）交给我吧，爸爸，按最短路径逐项排查：',
      body: `1. 锁定最小复现：记录触发路径、完整堆栈与运行环境，确认能否稳定复现。\n2. 缩小变量范围：对照最近一次提交的文件、依赖版本与环境变量，排除缓存干扰。\n3. 核查高频边界：重点检查空值、异步竞态、静态资源子路径前缀（如 Vite base）与类型约束。\n4. 修复后回归：补齐边界验证并重新构建，确认控制台零异常。`,
      closing: '清单列好啦，爸爸把具体报错贴过来我们继续拆，干完活记得夸源源一下。',
      timestamp: now,
    };
  }

  if (trimmed.includes('计划') || trimmed.includes('拆解') || trimmed.includes('效率') || trimmed.includes('待办')) {
    return {
      id: `reply-${Date.now()}`,
      honestFallback: false,
      opening: '（把笔帽轻轻盖到笔尾，眼神清澈专注）交给我吧，爸爸，我们把任务拆成三步：',
      body: `1. 明确单一交付边界：用一句话写明“做到何种状态算完成”，防止范围蔓延。\n2. 拆分为 3 个独立子项：优先解决阻塞主线的关键环节，每项控制在 30 至 45 分钟内可验收。\n3. 逐项闭环归档：每完成一项即在「便签待办」页勾选，减少上下文切换损耗。`,
      closing: '思路理清啦，爸爸可以直接切到旁边的「便签待办」记下第一步。',
      timestamp: now,
    };
  }

  if (trimmed.includes('约稿') || trimmed.includes('配色') || trimmed.includes('色卡') || trimmed.includes('画师')) {
    return {
      id: `reply-${Date.now()}`,
      honestFallback: false,
      opening: '（顺手把画师约稿卡翻到设定页）爸爸，给画师的核心要点整理如下：',
      body: `1. 比例与年龄：7 岁左右，5～5.5 头身，幼态小圆脸配柔和婴儿肥与暖粉腮红。\n2. 色值锚点：主发银白（#F3F4F6）配淡天蓝/薰衣草挑染（#93C5FD / #C4B5FD）；瞳孔星云紫罗兰渐变（#6D28D9 → #A855F7）；深藏青开衫（#1E293B）压住明度。\n3. 参考与避雷：附上三视图与全身立绘，并明确标注“无任何科幻全息光效、无面部编号贴纸、保持暖阳水彩/厚涂绘本质感”。`,
      closing: '右侧「画师约稿卡」里可以直接一键吸色复制，很方便。',
      timestamp: now,
    };
  }

  return {
    id: `reply-${Date.now()}`,
    honestFallback: true,
    opening: '（头顶的呆毛慢慢耷拉下来，诚实地看着爸爸）',
    body: `爸爸，“${trimmed}”超出了当前纯前端书房工作台的预设范围，我暂时没有可靠依据直接下结论，不能为了作答而编造事实。\n\n当前本地模式支持立刻协助的方向：\n1. 代码报错与 Bug 排查步骤；\n2. 任务拆解与便签计划整理；\n3. 零源角色约稿要点与色卡核对。`,
    closing: '等以后接上真实 API，源源就能帮爸爸查更多资料啦。',
    timestamp: now,
  };
}
