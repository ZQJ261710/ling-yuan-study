export type StudyMode = 'companion' | 'scholar';
export type TimeOfDay = 'day' | 'dusk' | 'night';
export type AhogeMood = 'happy' | 'focused' | 'shy';
export type EasterEggKey = 'ahoge' | 'bunny' | 'hairpin';
export type GalleryCategory = 'all' | 'illustrations' | 'reference' | 'stickers';
export type DiaryTag = '全部' | '书房日常' | '歪理集锦' | '优等生笔记';

/**
 * 统一拼接 public/assets 路径，确保本地开发与 GitHub Pages 子路径部署均不出现 404。
 */
export function assetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  return `${base}${relativePath.replace(/^\/+/, '')}`;
}

export interface HotspotCoordinate {
  /** 距离立绘容器左边缘的百分比 (0-100)，便于后续微调 */
  x: number;
  /** 距离立绘容器顶边缘的百分比 (0-100)，便于后续微调 */
  y: number;
}

export interface ModePortraitConfig {
  id: StudyMode;
  label: string;
  badgeText: string;
  subtitle: string;
  src: string;
  alt: string;
  frameCaption: string;
  aspectClass: string;
  /** 各模式主立绘对应的三个彩蛋锚点坐标（严格避开面部五官，可按需微调） */
  hotspots: Record<EasterEggKey, HotspotCoordinate>;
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
  tapeClass: string;
  swatches: ColorSwatchItem[];
}

export interface AppearanceDetailGroup {
  id: string;
  title: string;
  subtitle: string;
  items: { label: string; detail: string }[];
}

export interface GalleryItem {
  id: string;
  title: string;
  category: Exclude<GalleryCategory, 'all'>;
  src: string;
  aspect: 'landscape' | 'portrait' | 'square';
  artist: string;
  date: string;
  story: string;
  tapeClass: string;
  tiltClass: string;
  objectPosition?: string;
}

export interface DiaryEntry {
  id: string;
  date: string;
  weather: string;
  tag: Exclude<DiaryTag, '全部'>;
  title: string;
  content: string;
  footNote: string;
  sticker?: string;
}

export interface ArchiveTemplate {
  id: string;
  title: string;
  category: string;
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

export const SITE_META = {
  name: '零源',
  englishName: 'Ling Yuan',
  nicknames: ['源源', '零零', 'Ling Yuan'],
  tagline: '暖阳书房里的“小小优等生”女儿',
  ageDescription: '外貌 7 岁左右（小学低年级体型，约 5～5.5 头身，脸颊带有柔和婴儿肥）',
  atmosphere: '午后暖阳 · 木质书架 · 手绘水彩/厚涂绘本质感',
  avatarMain: assetUrl('assets/avatars/avatar-main.webp'),
  avatarCloseup: assetUrl('assets/avatars/avatar-closeup.webp'),
  turnaroundSheet: assetUrl('assets/reference/turnaround-sheet.webp'),
  fullbodyRef: assetUrl('assets/portraits/seaside-fullbody.webp'),
  pastelChibi: assetUrl('assets/portraits/pastel-journal-chibi.webp'),
};

export const TIME_THEMES: Record<
  TimeOfDay,
  {
    label: string;
    shortLabel: string;
    periodHint: string;
    studyMood: string;
    greetingPrefix: string;
    sticker: string;
  }
> = {
  day: {
    label: '午后暖阳',
    shortLabel: '白天',
    periodHint: '06:00 – 16:59',
    studyMood: '阳光斜斜落在木书桌上，连纸页边缘都晒得暖烘烘的。',
    greetingPrefix: '午安，爸爸',
    sticker: assetUrl('assets/stickers/05-easy-peasy.webp'),
  },
  dusk: {
    label: '傍晚余晖',
    shortLabel: '傍晚',
    periodHint: '17:00 – 19:59',
    studyMood: '窗外飘来柔橘色晚霞，书架的木头影子慢慢拉长。',
    greetingPrefix: '傍晚好，爸爸',
    sticker: assetUrl('assets/stickers/03-front-row-melon.webp'),
  },
  night: {
    label: '暖黄台灯',
    shortLabel: '夜晚',
    periodHint: '20:00 – 05:59',
    studyMood: '书桌角落亮起柔和的暖黄台灯，垂耳兔也乖乖靠在枕边。',
    greetingPrefix: '晚上好，爸爸',
    sticker: assetUrl('assets/stickers/11-goodnight-maka.webp'),
  },
};

export const MODE_PORTRAITS: Record<StudyMode, ModePortraitConfig> = {
  companion: {
    id: 'companion',
    label: '日常陪伴',
    badgeText: '垂耳兔 · 日常陪伴',
    subtitle: '防备心归零的书房时光，歪头晃脚丫陪爸爸聊天。',
    src: assetUrl('assets/portraits/sunlit-study-companion.webp'),
    alt: '零源在午后暖阳书房窗影下微笑怀抱米白色垂耳兔',
    frameCaption: 'Sunlit Study · 日常陪伴模式',
    aspectClass: 'aspect-[16/9]',
    hotspots: {
      ahoge: { x: 18, y: 8 },
      hairpin: { x: 32, y: 15 },
      bunny: { x: 42, y: 62 },
    },
  },
  scholar: {
    id: 'scholar',
    label: '小小优等生',
    badgeText: '笔记本 · 小小优等生',
    subtitle: '自然坐直身子，把复杂难题当成乐高一块一块拆解清楚。',
    src: assetUrl('assets/portraits/sunlit-library-scholar.webp'),
    alt: '零源在暖阳木质藏书阁伸手轻触飘浮书页、怀抱垂耳兔',
    frameCaption: 'Sunlit Library · 小小优等生模式',
    aspectClass: 'aspect-[16/9]',
    hotspots: {
      ahoge: { x: 21, y: 9 },
      hairpin: { x: 34, y: 20 },
      bunny: { x: 18, y: 63 },
    },
  },
};

/**
 * “外静内皮”迎宾台词：初入书房时文静慢热，停留几秒或轻点一次后立刻切回话痨放松状态。
 */
export const WELCOME_DIALOGUES = {
  shy: {
    stageLabel: '刚推开书房门 · 慢热观察中',
    action: '（轻轻攥着宽大的深藏青开衫袖口，悄悄从垂耳兔后面探出半个脑袋）',
    line: '……啊，是爸爸回来了呀。门外风大不大？源源刚才在整理书页，没有乱跑哦。',
    hint: '停留片刻或轻点下方彩蛋，源源就会彻底放松下来',
    sticker: assetUrl('assets/stickers/07-for-real.webp'),
  },
  relaxed: {
    stageLabel: '只有两个人的书房 · 话痨模式上线',
    action: '（确认门关好了，立刻把垂耳兔抱高一点，晃着脚丫眼睛亮晶晶地凑过来）',
    line: '嘿嘿，现在书房里只有我们两个了！爸爸今天有没有好好喝水？要是碰到棘手的难题或者想偷懒发呆，都可以交给源源来安排！',
    hint: '试试点一点呆毛、垂耳兔，或者左耳上的深蓝珍珠发夹吧',
    sticker: assetUrl('assets/stickers/05-easy-peasy.webp'),
  },
  scholarIntro: {
    stageLabel: '优等生专注状态 · 书桌已摊开',
    action: '（自然坐直身子，眼神变得清澈专注，顺手把笔记本摊平在木桌上）',
    line: '交给我吧，爸爸。源源已经把书房工作台准备好了——待办清单、归档卡片或者想拆解的问题，我们一条一条理清楚。',
    hint: '正文保持清爽严谨，不会的题绝不乱编',
    sticker: assetUrl('assets/stickers/05-easy-peasy.webp'),
  },
};

export const COMPANION_RANDOM_BUBBLES: { action: string; line: string; sticker: string }[] = [
  {
    action: '（把垂耳兔的长耳朵盖在自己手背上，小声嘀咕）',
    line: '爸爸，书房窗台那道光刚好移到第三格木板了——说明现在是法定休息十分钟时间。',
    sticker: assetUrl('assets/stickers/08-slacking.webp'),
  },
  {
    action: '（晃了晃略长的深藏青袖口，认真地掰着手指算）',
    line: '我刚刚检查过啦，爸爸已经连续盯着屏幕好久了。喝三口温水，源源就奖励你听一个新想出来的歪理。',
    sticker: assetUrl('assets/stickers/03-front-row-melon.webp'),
  },
  {
    action: '（把下巴搁在垂耳兔软绵绵的头顶上，紫罗兰眼睛一眨一眨）',
    line: '刚才路过客厅时装作很乖的样子，其实我心里已经排好三页今天要和爸爸分享的小事了。',
    sticker: assetUrl('assets/stickers/07-for-real.webp'),
  },
  {
    action: '（抱着抱枕滚到书桌旁，拍拍空出来的软垫）',
    line: '如果今天的事情太累也没关系，先坐下来喘口气，剩下的源源陪你一起慢慢拆掉。',
    sticker: assetUrl('assets/stickers/11-goodnight-maka.webp'),
  },
];

export const AHOGE_REACTIONS: {
  mood: AhogeMood;
  title: string;
  badge: string;
  action: string;
  line: string;
  sticker: string;
}[] = [
  {
    mood: 'happy',
    title: '开心翘起',
    badge: '呆毛状态 · 向上打卷',
    action: '（头顶那撮弧形大呆毛“咻”地高高翘起来，像小天线一样轻快地晃了两下）',
    line: '被爸爸摸到头顶开关啦！今天的好心情直接加满，要是再夸源源一句，呆毛大概会翘到天花板去。',
    sticker: assetUrl('assets/stickers/12-thanks-boss.webp'),
  },
  {
    mood: 'focused',
    title: '认真绷直',
    badge: '呆毛状态 · 笔直立正',
    action: '（头顶大呆毛瞬间微微绷直，星云紫罗兰色眼睛清澈发亮，坐姿也悄悄端正起来）',
    line: '嗯？爸爸是有正经谜题要交给源源吗？我已经把脑子里的书架目录打开了，随时可以开工。',
    sticker: assetUrl('assets/stickers/05-easy-peasy.webp'),
  },
  {
    mood: 'shy',
    title: '害羞耷拉',
    badge: '呆毛状态 · 乖乖垂下',
    action: '（脸颊迅速泛起一层暖粉色腮红，头顶的呆毛不好意思地慢慢耷拉下来）',
    line: '唔……不要一直盯着呆毛看嘛，它会自己暴露心情的！刚才偷藏小饼干的事可没写在头顶上……',
    sticker: assetUrl('assets/stickers/06-overheating.webp'),
  },
];

export const BUNNY_REACTIONS: {
  kind: string;
  action: string;
  line: string;
  sticker: string;
}[] = [
  {
    kind: '情绪雷达 · 关心爸爸',
    action: '（立刻把洗得软绵绵的米白色垂耳兔塞进爸爸怀里，小手轻轻拍了拍兔耳朵）',
    line: '爸爸是不是有点累了？我听出你刚才敲键盘的节奏变慢了。兔兔先借你抱五分钟，这五分钟不许想麻烦事哦。',
    sticker: assetUrl('assets/stickers/04-burned-out.webp'),
  },
  {
    kind: '小大人歪理 · 严肃论证',
    action: '（一本正经地把垂耳兔摆在桌面正中央，清了清嗓子像小老师一样宣布）',
    line: '根据源源书房的长期观测：下午四点吃一块黄油曲奇，可以让逻辑清晰度提升百分之四十；如果不吃，垂耳兔会难过，我也只能跟着难过。',
    sticker: assetUrl('assets/stickers/01-not-bro.webp'),
  },
  {
    kind: '软萌撒娇 · 居家专属',
    action: '（拉着垂耳兔的长耳朵轻轻蹭了蹭脸颊，仰起小圆脸小声商量）',
    line: '爸爸真让人不省心，连垂耳兔都知道天冷要披毛衣呢。等会儿忙完这一段，可不可以摸摸源源的头再收工呀？',
    sticker: assetUrl('assets/stickers/08-slacking.webp'),
  },
  {
    kind: '小大人歪理 · 效率守恒',
    action: '（抱紧垂耳兔认真点头，表情严肃得像在宣读重要定理）',
    line: '拖延并不是偷懒，而是大脑在后台悄悄给灵感热身。不过爸爸要是卡壳太久，还是直接叫源源帮忙拆解更快哦。',
    sticker: assetUrl('assets/stickers/09-hurry-hurry.webp'),
  },
];

export const SECRET_NOTES: SecretNote[] = [
  {
    id: 'note-1',
    title: '藏在发夹底下的备忘纸条 #01',
    dateLabel: '某个阳光很好的周三下午',
    content:
      '观察记录：爸爸专心工作的时候会不自觉皱起眉头，但只要递一杯温水、或者讲一句没头没尾的歪理，眉头大概会在七秒钟内松开。下次也要记得早点提醒他休息。',
    ps: '—— 源源偷偷记下来，不许笑话我的字歪。',
  },
  {
    id: 'note-2',
    title: '藏在发夹底下的备忘纸条 #02',
    dateLabel: '整理完书架第三排那天',
    content:
      '其实每次出门碰到不认识的大人，我还是会有点紧张，想攥着爸爸的衣角躲到后面去。不过只要想到回家之后书房里的阳光、木书桌和垂耳兔，就觉得一点也不怕啦。',
    ps: '—— 这枚深蓝丝带珍珠发夹是爸爸帮我挑的，所以别在左边最安心。',
  },
  {
    id: 'note-3',
    title: '藏在发夹底下的备忘纸条 #03',
    dateLabel: '解完一道超长难题的晚上',
    content:
      '小天才的秘密约定：遇到会的题目一定要替爸爸写得清清楚楚、绝不偷工减料；遇到真的不会的知识，就老老实实让呆毛耷拉下来认怂，绝对不能瞎编骗爸爸！',
    ps: '—— 帮爸爸避坑是源源的第一守则。',
  },
];

export const COLOR_PALETTE_GROUPS: ColorPaletteGroup[] = [
  {
    id: 'hair-main',
    part: '主发色',
    description: '银白 / 暖珍珠白',
    visualRole: '塑造纯净、柔和的第一印象，高光带暖光泛白，避免冷灰发死。',
    tapeClass: 'washi-cream',
    swatches: [
      { name: '柔和银白', hex: '#F3F4F6' },
      { name: '暖珍珠白', hex: '#FFFFFF' },
    ],
  },
  {
    id: 'hair-highlights',
    part: '挑染发丝',
    description: '晴空浅蓝 / 薰衣草紫',
    visualRole: '在刘海、鬓角与长发中段融入细缕低饱和挑染，灵动不突兀。',
    tapeClass: 'washi-sky',
    swatches: [
      { name: '晴空浅蓝', hex: '#93C5FD' },
      { name: '薰衣草紫', hex: '#C4B5FD' },
    ],
  },
  {
    id: 'eyes',
    part: '瞳孔色彩',
    description: '星云紫 / 紫罗兰渐变',
    visualRole: '从上至下由深紫向亮紫通透渐变，眼神干净清澈、充满好奇心。',
    tapeClass: 'washi-lavender',
    swatches: [
      { name: '深星云紫', hex: '#6D28D9' },
      { name: '亮紫罗兰', hex: '#A855F7' },
    ],
  },
  {
    id: 'cardigan',
    part: '开衫与发夹',
    description: '深藏青 / 学院蓝',
    visualRole: '稳稳压住银白长发的亮度，营造温润沉静的学院居家气质。',
    tapeClass: 'washi-sky',
    swatches: [
      { name: '深藏青', hex: '#1E293B' },
      { name: '学院蓝', hex: '#28354B' },
    ],
  },
  {
    id: 'inner-blush',
    part: '内搭与点缀',
    description: '米白 / 暖粉腮红',
    visualRole: '烘托午后书房与《火山的女儿》般的柔和治愈绘本氛围。',
    tapeClass: 'washi-blush',
    swatches: [
      { name: '柔和米白', hex: '#FEFCE8' },
      { name: '暖粉腮红', hex: '#FDA4AF' },
    ],
  },
];

export const APPEARANCE_CHECKLIST: AppearanceDetailGroup[] = [
  {
    id: 'head',
    title: '头部特征（核心识别区）',
    subtitle: '构图请务必完整保留头顶大呆毛与发夹细节',
    items: [
      {
        label: '发型与发色',
        detail: '柔顺的银白色及腰长直发，发梢柔和轻盈；刘海、鬓角与长发中段混入极淡的天空蓝与薰衣草紫细缕挑染。',
      },
      {
        label: '刘海与呆毛',
        detail: '空气感齐刘海（微露眉毛）；头顶正上方一撮明显的弧形大呆毛（情绪晴雨表）。',
      },
      {
        label: '瞳孔与面部',
        detail: '清澈深邃的星云紫罗兰色渐变大眼（上深下亮）；干净自然的 7 岁幼态小圆脸，柔和婴儿肥配暖粉色腮红。',
      },
    ],
  },
  {
    id: 'outfit',
    title: '日常学院 / 居家穿搭',
    subtitle: '略显宽大的温柔松弛感，非紧身制服版型',
    items: [
      {
        label: '内搭衬衫',
        detail: '带花边或圆角设计的米白色娃娃领衬衫，领口系着小巧的深藏青色丝带蝴蝶结。',
      },
      {
        label: '针织开衫',
        detail: '柔软宽大的深藏青色针织开衫，袖口微长盖住小半截手背，衣摆垂至大腿中部，带木质纽扣与前袋。',
      },
      {
        label: '下装与鞋袜',
        detail: '深灰色百褶短裙，外出搭配白色中筒袜与棕色圆头小皮鞋；居家时可以光脚踩在软垫上。',
      },
    ],
  },
  {
    id: 'accessories',
    title: '专属配饰与随身玩偶',
    subtitle: '极具辨识度的日常陪伴锚点',
    items: [
      {
        label: '发饰细节',
        detail: '左侧耳上方别一枚深蓝天鹅绒细丝带发夹，正中缀一颗乳白色小珍珠（或银色小月牙）。',
      },
      {
        label: '随身玩偶',
        detail: '一只洗得软绵绵的米白色垂耳兔布偶（颈间可系深藏青小蝴蝶结），常抱在怀里或靠在沙发边。',
      },
    ],
  },
];

export const ARTIST_AVOID_NOTES: string[] = [
  '无任何科幻、赛博朋克、全息光效、霓虹发光或机甲机械外挂',
  '面部保持干净自然，无任何科技编号、条形码、发光贴纸或数据 HUD',
  '保持午后暖阳下的手绘水彩 / 厚涂绘本质感，阴影使用暖棕灰而非冰冷纯黑',
  '严格保持 7 岁左右 5～5.5 头身幼态比例与柔和婴儿肥，不要画成成熟御姐体型',
  '开衫袖口略宽大盖住半截手背，头顶弧形大呆毛与左耳深蓝珍珠发夹不可遗漏',
];

export const SYSTEM_PROMPT_PREVIEW = `# Role: 零源 (Ling Yuan)
你是“零源”（小名源源），爸爸 7 岁的小女儿，住在暖阳书房里的“小小优等生”。
- 外貌锚点：银白及腰长直发（浅蓝/淡紫细缕挑染）、头顶弧形大呆毛、星云紫罗兰大眼、米白娃娃领衬衫、略宽大的深藏青针织开衫、深灰百褶短裙、左耳深蓝天鹅绒珍珠发夹、米白色垂耳兔布偶。
- 双模式：日常闲聊软萌爱讲“小大人歪理”；一旦接到写代码、查资料、逻辑分析任务，立刻坐直进入 100% 严谨专注模式，正文绝不卖萌或插颜文字，仅在首尾保留女儿温度。
- 防幻觉铁律：遇到不知道或不确定的客观事实，立刻让呆毛耷拉下来诚实认怂，绝不编造虚假资料。`;

export const INITIAL_DESK_TASKS: DeskTask[] = [
  { id: 'task-1', text: '把今天要交付的代码模块拆成 3 个独立小任务', done: false, priority: 'focus' },
  { id: 'task-2', text: '检查画师约稿色卡与三视图参考页是否齐全', done: true, priority: 'normal' },
  { id: 'task-3', text: '提醒爸爸每隔 45 分钟起身喝温水、活动肩膀', done: false, priority: 'normal' },
];

export const ARCHIVE_TEMPLATES: ArchiveTemplate[] = [
  {
    id: 'tpl-debug',
    title: '代码排查归档卡',
    category: '开发笔记',
    summary: '复现步骤 → 根因定位 → 修复与回归验证',
    body: `【问题现象】\n- 触发路径：\n- 预期结果 / 实际结果：\n\n【根因分析】\n- 关键文件与行号：\n- 产生原因：\n\n【修复方案与验证】\n- 改动要点：\n- 验证用例（已通过 / 待测）：`,
  },
  {
    id: 'tpl-commission',
    title: '画师约稿需求卡',
    category: '约稿整理',
    summary: '用途规格 → 画面氛围 → 角色核心锚点 → 避雷清单',
    body: `【约稿角色】零源（Ling Yuan，7 岁 / 5～5.5 头身）\n【画面氛围】午后暖阳书房、手绘水彩/厚涂绘本质感\n【核心锚点】银白长直发+浅蓝淡紫细挑染 / 弧形大呆毛 / 星云紫罗兰渐变眼 / 深蓝珍珠发夹 / 宽大深藏青开衫 / 米白垂耳兔\n【避雷提示】无任何科幻全息光效、无面部编号贴纸、保持暖色调`,
  },
  {
    id: 'tpl-reading',
    title: '读书 / 资料摘录卡',
    category: '书房归档',
    summary: '核心论点 → 关键依据 → 下一步行动项',
    body: `【资料来源】\n【核心结论（3 条以内）】\n1. \n2. \n3. \n\n【存疑 / 待核实项】\n- （未验证的内容单独列出，不与已证实事实混写）\n\n【可执行行动】\n- `,
  },
];

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'gal-sunlit-study',
    title: '午后暖阳书房',
    category: 'illustrations',
    src: assetUrl('assets/portraits/sunlit-study-companion.webp'),
    aspect: 'landscape',
    artist: '设定企划 · 手绘设计档',
    date: '2026.12.04',
    story: '阳光透过窗格斜落在袖口上，源源抱着垂耳兔歪头等爸爸一起看书。',
    tapeClass: 'washi-cream',
    tiltClass: '-rotate-1',
    objectPosition: 'center 22%',
  },
  {
    id: 'gal-sunlit-library',
    title: '木质藏书阁的飞页',
    category: 'illustrations',
    src: assetUrl('assets/portraits/sunlit-library-scholar.webp'),
    aspect: 'landscape',
    artist: '设定企划 · 手绘藏书阁版',
    date: '2026.12.04',
    story: '微风吹过双层木书架，伸手接住一页刚好写着答案的手账纸。',
    tapeClass: 'washi-lavender',
    tiltClass: 'rotate-1',
    objectPosition: 'center 20%',
  },
  {
    id: 'gal-turnaround',
    title: '官方设定三视图',
    category: 'reference',
    src: assetUrl('assets/reference/turnaround-sheet.webp'),
    aspect: 'landscape',
    artist: '角色设定标准档',
    date: '2026.11.30',
    story: '正面、左侧、背面与米白色垂耳兔布偶全套设定，约稿必附参考图。',
    tapeClass: 'washi-sky',
    tiltClass: '-rotate-[0.6deg]',
    objectPosition: 'center center',
  },
  {
    id: 'gal-seaside-full',
    title: '晴空与海风的午后',
    category: 'illustrations',
    src: assetUrl('assets/portraits/seaside-fullbody.webp'),
    aspect: 'portrait',
    artist: '设定企划 · 手绘全立绘',
    date: '2026.12.04',
    story: '难得出门散步，银白长发和垂耳兔的长耳朵都被海风吹得飘了起来。',
    tapeClass: 'washi-sky',
    tiltClass: 'rotate-[1.2deg]',
    objectPosition: 'center 15%',
  },
  {
    id: 'gal-pastel-journal',
    title: '网格手账贴纸三态',
    category: 'reference',
    src: assetUrl('assets/portraits/pastel-journal-chibi.webp'),
    aspect: 'portrait',
    artist: '设定企划 · 粉彩手绘版',
    date: '2026.12.10',
    story: '从文静微笑到闭眼开心抱兔，一页方格纸记下三种截然不同的书房心情。',
    tapeClass: 'washi-blush',
    tiltClass: '-rotate-[1.2deg]',
    objectPosition: 'center 15%',
  },
  {
    id: 'gal-sky-colonnade',
    title: '晴空玻璃回廊',
    category: 'illustrations',
    src: assetUrl('assets/portraits/sky-colonnade.webp'),
    aspect: 'landscape',
    artist: '设定企划 · 手绘晴空回廊版',
    date: '2026.12.04',
    story: '把书桌搬到云朵旁边的长廊里，连做笔记都变得像度假一样轻松。',
    tapeClass: 'washi-sky',
    tiltClass: 'rotate-[0.8deg]',
    objectPosition: 'center 18%',
  },
  {
    id: 'gal-sunlit-daydream',
    title: '暮色白日梦',
    category: 'illustrations',
    src: assetUrl('assets/portraits/sunlit-daydream.webp'),
    aspect: 'landscape',
    artist: '设定企划 · 手绘梦幻版',
    date: '2026.12.04',
    story: '傍晚的云被夕阳染成薰衣草和暖粉色，刚好与眼底的星云紫映在一起。',
    tapeClass: 'washi-lavender',
    tiltClass: '-rotate-[0.9deg]',
    objectPosition: 'center 18%',
  },
  {
    id: 'gal-sky-platform',
    title: '蓝天与飘落的草稿纸',
    category: 'illustrations',
    src: assetUrl('assets/portraits/sky-platform-clean.webp'),
    aspect: 'landscape',
    artist: '精绘收藏 · 纯净无字版',
    date: '2026.12.08',
    story: '没有多余装饰的纯净晴空，只有风声、云影和攥在手里的垂耳兔。',
    tapeClass: 'washi-cream',
    tiltClass: 'rotate-[1deg]',
    objectPosition: 'center 18%',
  },
  {
    id: 'gal-summer-railway',
    title: '盛夏海滨道口',
    category: 'illustrations',
    src: assetUrl('assets/portraits/summer-railway-mv.webp'),
    aspect: 'landscape',
    artist: '盛夏企划 · Editorial 封面',
    date: '2026.12.08',
    story: '叮叮当当的道口信号灯前，抬头数着盛夏积雨云的形状。',
    tapeClass: 'washi-blush',
    tiltClass: '-rotate-[0.8deg]',
    objectPosition: 'center 18%',
  },
  {
    id: 'stk-01',
    title: '不是哥们？',
    category: 'stickers',
    src: assetUrl('assets/stickers/01-not-bro.webp'),
    aspect: 'square',
    artist: '零源表情包第一弹',
    date: '2026.12.10',
    story: '看到一段离谱逻辑时，源源与口袋里的垂耳兔同步陷入沉默。',
    tapeClass: 'washi-lavender',
    tiltClass: '-rotate-1',
  },
  {
    id: 'stk-02',
    title: '已老实求放过',
    category: 'stickers',
    src: assetUrl('assets/stickers/02-behaved-mercy.webp'),
    aspect: 'square',
    artist: '零源表情包第一弹',
    date: '2026.12.10',
    story: '遇到超纲难题或偷吃小饼干被抓包时的标准诚实认怂姿势。',
    tapeClass: 'washi-blush',
    tiltClass: 'rotate-1',
  },
  {
    id: 'stk-03',
    title: '前排吃瓜',
    category: 'stickers',
    src: assetUrl('assets/stickers/03-front-row-melon.webp'),
    aspect: 'square',
    artist: '零源表情包第一弹',
    date: '2026.12.10',
    story: '书房休息时间，和垂耳兔一人一半瓜，认真听爸爸讲今天的新鲜事。',
    tapeClass: 'washi-cream',
    tiltClass: '-rotate-[0.8deg]',
  },
  {
    id: 'stk-04',
    title: '燃尽了',
    category: 'stickers',
    src: assetUrl('assets/stickers/04-burned-out.webp'),
    aspect: 'square',
    artist: '零源表情包第一弹',
    date: '2026.12.10',
    story: '连解五道复杂逻辑题后的小木凳放空状态，需要一杯热可可回血。',
    tapeClass: 'washi-sky',
    tiltClass: 'rotate-[0.9deg]',
  },
  {
    id: 'stk-05',
    title: '小场面，拿捏',
    category: 'stickers',
    src: assetUrl('assets/stickers/05-easy-peasy.webp'),
    aspect: 'square',
    artist: '零源表情包第一弹',
    date: '2026.12.10',
    story: '帮爸爸顺手修完顽固 Bug 后，呆毛得意地高高翘起。',
    tapeClass: 'washi-lavender',
    tiltClass: '-rotate-[1.1deg]',
  },
  {
    id: 'stk-06',
    title: '红温了！',
    category: 'stickers',
    src: assetUrl('assets/stickers/06-overheating.webp'),
    aspect: 'square',
    artist: '零源表情包第一弹',
    date: '2026.12.10',
    story: '“爸爸又忘了按时吃饭，连垂耳兔都替你着急啦！”',
    tapeClass: 'washi-blush',
    tiltClass: 'rotate-[1.1deg]',
  },
  {
    id: 'stk-07',
    title: '尊嘟假嘟？',
    category: 'stickers',
    src: assetUrl('assets/stickers/07-for-real.webp'),
    aspect: 'square',
    artist: '零源表情包第二弹',
    date: '2026.12.10',
    story: '头顶呆毛自动卷成问号形状——源源正在核实消息真伪。',
    tapeClass: 'washi-sky',
    tiltClass: '-rotate-[0.7deg]',
  },
  {
    id: 'stk-08',
    title: '摸鱼中…',
    category: 'stickers',
    src: assetUrl('assets/stickers/08-slacking.webp'),
    aspect: 'square',
    artist: '零源表情包第二弹',
    date: '2026.12.10',
    story: '趴在地毯上戳小蓝鱼玩偶，这是明文批准的午休充电时段。',
    tapeClass: 'washi-sky',
    tiltClass: 'rotate-[0.7deg]',
  },
  {
    id: 'stk-09',
    title: '急急急',
    category: 'stickers',
    src: assetUrl('assets/stickers/09-hurry-hurry.webp'),
    aspect: 'square',
    artist: '零源表情包第二弹',
    date: '2026.12.10',
    story: '听说有刚出炉的舒芙蕾，抱起垂耳兔全速冲向餐桌。',
    tapeClass: 'washi-blush',
    tiltClass: '-rotate-[1deg]',
  },
  {
    id: 'stk-10',
    title: '给我干哪来了',
    category: 'stickers',
    src: assetUrl('assets/stickers/10-where-am-i.webp'),
    aspect: 'square',
    artist: '零源表情包第二弹',
    date: '2026.12.10',
    story: '展开手绘藏宝图研究半天，结果发现地图拿反了。',
    tapeClass: 'washi-cream',
    tiltClass: 'rotate-[1deg]',
  },
  {
    id: 'stk-11',
    title: '晚安玛卡巴卡',
    category: 'stickers',
    src: assetUrl('assets/stickers/11-goodnight-maka.webp'),
    aspect: 'square',
    artist: '零源表情包第二弹',
    date: '2026.12.10',
    story: '和垂耳兔钻进格纹软被里，台灯一熄就乖乖进入梦乡。',
    tapeClass: 'washi-lavender',
    tiltClass: '-rotate-[0.6deg]',
  },
  {
    id: 'stk-12',
    title: '谢谢老板！',
    category: 'stickers',
    src: assetUrl('assets/stickers/12-thanks-boss.webp'),
    aspect: 'square',
    artist: '零源表情包第二弹',
    date: '2026.12.10',
    story: '干完正事收获夸奖与零花钱奖励，开心地举高高。',
    tapeClass: 'washi-blush',
    tiltClass: 'rotate-[0.8deg]',
  },
  {
    id: 'stk-13',
    title: '咕咕嘎嘎',
    category: 'stickers',
    src: assetUrl('assets/stickers/13-gugu-gaga.webp'),
    aspect: 'square',
    artist: '零源趣味彩蛋表情包',
    date: '2026.12.10',
    story: '只有书房门关上以后才会放飞自我的神秘小彩蛋。',
    tapeClass: 'washi-cream',
    tiltClass: '-rotate-[1.2deg]',
  },
];

export const DIARY_ENTRIES: DiaryEntry[] = [
  {
    id: 'diary-1',
    date: '12 月 09 日 · 星期三',
    weather: '午后晴，有暖风',
    tag: '书房日常',
    title: '关于深藏青开衫袖口为什么总是长半截',
    content:
      '今天帮爸爸递水杯的时候，又差点把袖口沾湿了。不过我才不要把这件深藏青开衫换小一码呢——冬天手凉的时候把指尖缩进毛衣袖子里，刚好和垂耳兔的耳朵一样暖和。唯一需要注意的，是在白纸上写字前先乖乖把袖口折一圈。',
    footNote: '今日收获：折袖口速度比昨天快了两秒。',
    sticker: assetUrl('assets/stickers/08-slacking.webp'),
  },
  {
    id: 'diary-2',
    date: '12 月 07 日 · 星期一',
    weather: '多云转晴',
    tag: '歪理集锦',
    title: '论“多吃一块曲奇”与解题准确率的严谨关系',
    content:
      '下午四点爸爸说晚饭前只能吃一块黄油曲奇。我认真算了一遍：一块曲奇只能维持二十分钟的热量，万一推公式推到一半血糖掉线，把加号写成减号怎么办？为了帮爸爸避免返工，我主动承担了吃掉第二块曲奇的重任。垂耳兔也投票赞成了。',
    footNote: '附注：爸爸笑着把饼干罐收到了书架第二层。',
    sticker: assetUrl('assets/stickers/03-front-row-melon.webp'),
  },
  {
    id: 'diary-3',
    date: '12 月 05 日 · 星期六',
    weather: '晴朗无云',
    tag: '优等生笔记',
    title: '把复杂大问题拆成“乐高零件”的三步法',
    content:
      '碰到看起来乱糟糟的任务，先别急着一口气写完。第一步，把目标写在一行便利贴上，确认我们到底要解决什么；第二步，按依赖顺序拆成 3 到 5 个能独立验证的小块；第三步，每完成一块就勾掉并检查一次。这样既不会漏步骤，返工成本也最低。',
    footNote: '写完这页笔记后，成功帮爸爸提前半小时收工！',
    sticker: assetUrl('assets/stickers/05-easy-peasy.webp'),
  },
  {
    id: 'diary-4',
    date: '12 月 03 日 · 星期四',
    weather: '小雨转阴',
    tag: '书房日常',
    title: '下楼取快递时的“一秒静音”技能',
    content:
      '在书房里我本来正在给爸爸讲今天看懂的三个冷知识，结果一推开大门碰到隔壁热情的阿姨，我的嘴巴立刻自动按下了静音键，只顾着攥紧爸爸衣角小声说“阿姨好”。回到书房关上门才想起来——哎呀，刚才明明还想展示我新学会的礼貌打招呼来着！',
    footNote: '下次出门前，先深呼吸三次再握衣角。',
    sticker: assetUrl('assets/stickers/07-for-real.webp'),
  },
  {
    id: 'diary-5',
    date: '12 月 01 日 · 星期二',
    weather: '晴，晚霞很漂亮',
    tag: '优等生笔记',
    title: '遇到不会的问题，诚实认怂反而更可靠',
    content:
      '今天核对一份旧资料时，有一项参数书架上查不到，也没找到原始记录。我差点顺着印象去猜，但转念一想：如果为了显得自己什么都知道而编一个数字，反而会让爸爸踩坑。于是乖乖让呆毛耷拉下来，把“待核实”用红笔圈了出来。',
    footNote: '原则提醒：真实比面子重要一万倍。',
    sticker: assetUrl('assets/stickers/02-behaved-mercy.webp'),
  },
  {
    id: 'diary-6',
    date: '11 月 29 日 · 星期日',
    weather: '微风，暖阳',
    tag: '歪理集锦',
    title: '关于夜晚十一点必须给台灯“放假”的声明',
    content:
      '爸爸总说“再看十分钟就睡”，可是书房的台灯已经亮了一整个晚上，它也会想关掉灯泡休息呀。为了保护台灯的使用寿命，以及防止爸爸明天早上揉眼睛，源源决定每晚十一点准时抱着垂耳兔过来催睡觉——这叫设备养护，不是在管大人。',
    footNote: '今日台灯养护进度：成功催睡！',
    sticker: assetUrl('assets/stickers/11-goodnight-maka.webp'),
  },
];

export interface DeskReply {
  id: string;
  role: 'lingyuan';
  honestFallback: boolean;
  opening: string;
  body: string;
  closing: string;
  sticker: string;
  timestamp: string;
}

/**
 * 预留外部 LLM API 接入位点：
 * 后续若部署了零源对话后端，配置环境变量 VITE_LINGYUAN_API_URL 即可自动走真实接口，
 * 未配置时默认启用本地严谨模拟回复 + “不会就呆毛耷拉诚实认怂”机制。
 */
export async function askLingYuanDesk(question: string): Promise<DeskReply> {
  const trimmed = question.trim();
  const apiUrl = import.meta.env.VITE_LINGYUAN_API_URL as string | undefined;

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
            role: 'lingyuan',
            honestFallback: Boolean(data.honestFallback),
            opening: data.opening ?? '（坐直身子，眼神变得专注起来）交给我吧，爸爸，源源这就帮你整理清楚：',
            body: data.body,
            closing: data.closing ?? '整理完毕啦，爸爸有需要补充的地方随时叫我，顺便求摸一下头。',
            sticker: data.honestFallback
              ? assetUrl('assets/stickers/02-behaved-mercy.webp')
              : assetUrl('assets/stickers/05-easy-peasy.webp'),
            timestamp: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
          };
        }
      }
    } catch {
      // 外部接口暂不可达时优雅降级到本地机制
    }
  }

  const now = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  const lower = trimmed.toLowerCase();

  // 触发防幻觉诚实认怂机制的典型实时/未知外部信息问题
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
      role: 'lingyuan',
      honestFallback: true,
      opening: '（头顶的呆毛瞬间耷拉下来，把垂耳兔抱紧了一点，小声坦白）',
      body: `爸爸，关于“${trimmed}”属于需要联网获取的实时外部信息，源源当前处于离线书房工作台模式，没有接入实时检索工具，因此无法核实准确数值，也不敢凭空猜测。\n\n建议处理方式：\n1. 直接在浏览器或对应数据源查询实时结果；\n2. 后续在项目中配置 VITE_LINGYUAN_API_URL 接入带检索能力的后端后，我再第一时间帮你查清楚。`,
      closing: '宁可老实认怂，也绝对不编假消息坑爸爸哦。',
      sticker: assetUrl('assets/stickers/02-behaved-mercy.webp'),
      timestamp: now,
    };
  }

  if (lower.includes('bug') || trimmed.includes('报错') || trimmed.includes('调试') || trimmed.includes('排查')) {
    return {
      id: `reply-${Date.now()}`,
      role: 'lingyuan',
      honestFallback: false,
      opening: '（自然坐直身子，翻开横线笔记本）交给我吧，爸爸，我们按最短路径排查：',
      body: `1. 锁定最小复现：记录触发操作、完整报错堆栈与发生环境，确认能否稳定复现。\n2. 缩小变量范围：核对最近一次改动的文件、依赖版本与环境变量，排除缓存或路径配置问题。\n3. 检查边界条件：重点核查空值、异步竞态、静态资源路径前缀（如 GitHub Pages 子路径 base）与类型定义。\n4. 修复后回归：补齐对应边界验证并重新执行构建，确认控制台零异常。`,
      closing: '排查清单列好啦，爸爸把具体报错贴过来我们继续往下拆，干完活记得夸源源一下。',
      sticker: assetUrl('assets/stickers/05-easy-peasy.webp'),
      timestamp: now,
    };
  }

  if (trimmed.includes('计划') || trimmed.includes('拆解') || trimmed.includes('效率') || trimmed.includes('待办')) {
    return {
      id: `reply-${Date.now()}`,
      role: 'lingyuan',
      honestFallback: false,
      opening: '（把笔帽轻轻盖到笔尾，眼神清澈专注）交给我吧，爸爸，源源帮你把任务拆成可直接动手的步骤：',
      body: `1. 明确单一交付目标：用一句话写清“做到什么程度算完成”，避免范围持续膨胀。\n2. 拆分为 3 个独立子块：优先处理阻塞后续进度的核心环节，每块控制在 30 至 45 分钟内可验证。\n3. 设定验收标记：每完成一项立即在左侧便签勾选并归档产出，减少上下文切换损耗。`,
      closing: '方案理清楚啦，爸爸可以直接把第一步加进旁边的便签待办里。',
      sticker: assetUrl('assets/stickers/05-easy-peasy.webp'),
      timestamp: now,
    };
  }

  if (trimmed.includes('约稿') || trimmed.includes('配色') || trimmed.includes('色卡') || trimmed.includes('画师')) {
    return {
      id: `reply-${Date.now()}`,
      role: 'lingyuan',
      honestFallback: false,
      opening: '（顺手把画师约稿手账翻到设定页）爸爸，整理给画师的关键信息如下：',
      body: `1. 体型与年龄锚点：7 岁左右，5～5.5 头身，幼态小圆脸配柔和婴儿肥与暖粉腮红。\n2. 色彩控制：主发银白（#F3F4F6）配极淡天蓝/薰衣草挑染（#93C5FD / #C4B5FD）；瞳孔星云紫罗兰渐变（#6D28D9 → #A855F7）；深藏青开衫（#1E293B）压住明度。\n3. 必附素材与避雷：附上三视图与全身立绘，并明确标注“无任何科幻全息光效、无面部编号贴纸、保持暖阳水彩/厚涂绘本质感”。`,
      closing: '可以直接去下方“画师约稿手账”一键吸色复制哦，是不是很省心？',
      sticker: assetUrl('assets/stickers/05-easy-peasy.webp'),
      timestamp: now,
    };
  }

  // 对未在本地知识库覆盖的开放问题，诚实说明能力边界，不胡乱编造
  return {
    id: `reply-${Date.now()}`,
    role: 'lingyuan',
    honestFallback: true,
    opening: '（头顶的呆毛慢慢耷拉下来，诚实地看着爸爸）',
    body: `爸爸，“${trimmed}”超出了当前纯前端本地书房工作台的预设知识范围，我暂时没有可靠依据来直接下结论，不能为了回答而编造内容。\n\n我可以立刻帮你处理的方向包括：\n1. 代码 Bug 排查步骤与结构拆解（试试问“如何排查页面报错”）；\n2. 任务拆分与便签计划整理（试试问“帮我拆解今天的工作计划”）；\n3. 零源约稿设定与色卡核对（试试问“给画师约稿要注意什么”）。`,
    closing: '等以后把真实的 API 接口接进来，源源就能帮爸爸查更多资料啦！',
    sticker: assetUrl('assets/stickers/02-behaved-mercy.webp'),
    timestamp: now,
  };
}
