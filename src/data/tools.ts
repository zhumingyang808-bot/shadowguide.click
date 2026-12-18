export interface ToolMeta {
  slug: string;
  order: number;
  name: string;
  shortDesc: string;
  category: '成本核算' | '流量规划' | '速度与带宽' | '品牌筛选';
  formulaNote: string;
}

export const TOOLS: ToolMeta[] = [
  {
    slug: 'per-gb-cost',
    order: 1,
    name: '每GB费用计算器',
    shortDesc: '输入套餐价格与流量额度，按月付、年付或一次性口径计算每GB单价及折扣参考价。',
    category: '成本核算',
    formulaNote: '每GB成本 = 实际付款金额 ÷ 对应周期总流量（年付默认按12个刷新周期估算）',
  },
  {
    slug: 'effective-traffic-cost',
    order: 2,
    name: '实际使用流量成本计算器',
    shortDesc: '区分标称单价、倍率调整后单价与按真实使用量核算的实际每GB使用成本、剩余流量与利用率。',
    category: '成本核算',
    formulaNote: '标称单价 = 付款 ÷ 标称流量；倍率调整单价 = 付款 ÷ (标称流量 ÷ 倍率)；实际成本 = 实际付款 ÷ 实际使用流量',
  },
  {
    slug: 'monthly-vs-annual',
    order: 3,
    name: '月付与年付比较计算器',
    shortDesc: '对比连续12个月月付总支出与年付一次性预付金额，计算差额、月均折算与回本周期。',
    category: '成本核算',
    formulaNote: '年付月均 = 年付总额 ÷ 12；节省金额 = 月付×12 − 年付总额',
  },
  {
    slug: 'multiplier-converter',
    order: 4,
    name: '流量倍率换算器',
    shortDesc: '直观展示不同倍率节点下，100GB–1000GB 套餐的实际可消耗流量与损耗比例。',
    category: '流量规划',
    formulaNote: '实际可用 = 标称流量 ÷ 倍率；消耗 10GB 真实下载在 k 倍率下扣除 10×k GB',
  },
  {
    slug: 'one-time-runway',
    order: 5,
    name: '一次性流量剩余周期估算',
    shortDesc: '根据一次性不限时流量包总量与日常月均消耗，估算可用月数与折合月均成本。',
    category: '流量规划',
    formulaNote: '预计可用月数 = 总流量 ÷ 预估月消耗；折合月均成本 = 一次性金额 ÷ 可用月数',
  },
  {
    slug: 'bandwidth-download-time',
    order: 6,
    name: '带宽与下载时间计算器',
    shortDesc: '按十进制单位换算带宽（Mbps）与理论下载速率（MB/s），估算大文件下载耗时。',
    category: '速度与带宽',
    formulaNote: '理论速率(MB/s) = 带宽(Mbps) ÷ 8；理论耗时(秒) = 文件大小(GB)×1000 ÷ 理论速率',
  },
  {
    slug: 'monthly-traffic-estimator',
    order: 7,
    name: '月度流量需求估算器',
    shortDesc: '按日常网页、AI工具、高清视频与远程办公时长，估算每月实际所需流量区间。',
    category: '流量规划',
    formulaNote: '月需求 = 各场景日均消耗 × 30 天（示例参数仅供估算参考）',
  },
  {
    slug: 'budget-filter',
    order: 8,
    name: '多品牌预算筛选器',
    shortDesc: '按月付预算上限、周期类型与最低流量门槛，实时筛选 30 家品牌数据库中的匹配套餐。',
    category: '品牌筛选',
    formulaNote: '仅筛选已公布明确价格与流量额度的套餐，未知流量不参与单价排序',
  },
  {
    slug: 'brand-comparator',
    order: 9,
    name: '多品牌横向比较器',
    shortDesc: '选择 2–4 家品牌同台对比价格、流量、周期、优惠码、协议与线路特征。',
    category: '品牌筛选',
    formulaNote: '所有参数直接读取统一品牌与套餐数据库，保持原始口径一致',
  },
  {
    slug: 'cumulative-spend',
    order: 10,
    name: '长期订阅累计支出计算器',
    shortDesc: '模拟 6 个月、12 个月、24 个月与 36 个月的累计订阅费用变化曲线与优惠影响。',
    category: '成本核算',
    formulaNote: '累计支出 = 首期实付 + 后续续费周期 × 续费单价',
  },
];

export function getToolBySlug(slug: string): ToolMeta | undefined {
  return TOOLS.find((t) => t.slug === slug);
}
