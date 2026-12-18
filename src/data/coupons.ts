export interface CouponEntry {
  brandId: string;
  brandName: string;
  code: string | null;
  altCaseCode?: string;
  discountRate: number | null; // e.g., 0.8 for 8折
  discountLabel: string;
  applicableScope: string;
  status: 'confirmed' | 'unconfirmed-scope' | 'none';
  notes?: string;
}

export const COUPONS: CouponEntry[] = [
  {
    brandId: 'kuaili',
    brandName: '快狸',
    code: 'kl888',
    discountRate: 0.8,
    discountLabel: '8折优惠',
    applicableScope: '小狸、灵狸、天狸、森狸等周期订阅套餐（狸王一次性套餐与美国家宽适用范围以结算页面为准）',
    status: 'confirmed',
  },
  {
    brandId: 'jilianyun',
    brandName: '极连云',
    code: 'jly888',
    altCaseCode: 'JLY888',
    discountRate: null,
    discountLabel: '以结算页面显示为准',
    applicableScope: '具体折扣比例与适用套餐以官网结算页面为准',
    status: 'unconfirmed-scope',
    notes: '资料同时记录小写 jly888 与大写 JLY888。',
  },
  {
    brandId: 'guangnianti',
    brandName: '光年梯',
    code: 'gnt80',
    altCaseCode: 'GNT80',
    discountRate: null,
    discountLabel: '以结算页面显示为准',
    applicableScope: '具体折扣比例与适用套餐以官网结算页面为准',
    status: 'unconfirmed-scope',
    notes: '资料同时记录小写 gnt80 与大写 GNT80。',
  },
  {
    brandId: 'dalaoyun',
    brandName: '大佬云',
    code: 'dly88',
    discountRate: null,
    discountLabel: '以结算页面显示为准',
    applicableScope: '具体折扣比例与适用套餐以官网结算页面为准',
    status: 'unconfirmed-scope',
  },
  {
    brandId: 'guangsuyun',
    brandName: '光速云',
    code: null,
    discountRate: null,
    discountLabel: '暂无优惠码',
    applicableScope: '当前无优惠码',
    status: 'none',
  },
  {
    brandId: 'muguang',
    brandName: '暮光加速',
    code: null,
    discountRate: null,
    discountLabel: '暂无优惠码',
    applicableScope: '当前无优惠码',
    status: 'none',
  },
  {
    brandId: 'edgenova',
    brandName: 'Edgenova',
    code: 'xk808',
    discountRate: null,
    discountLabel: '以结算页面显示为准',
    applicableScope: '具体折扣比例与适用套餐以官网结算页面为准',
    status: 'unconfirmed-scope',
  },
  {
    brandId: 'sujie',
    brandName: '速界',
    code: 'sujie888',
    discountRate: null,
    discountLabel: '以结算页面显示为准',
    applicableScope: '具体折扣比例与适用套餐以官网结算页面为准',
    status: 'unconfirmed-scope',
  },
  {
    brandId: 'liulianyun',
    brandName: '榴莲云',
    code: 'll88',
    discountRate: null,
    discountLabel: '以结算页面显示为准',
    applicableScope: '具体折扣比例与适用套餐以官网结算页面为准',
    status: 'unconfirmed-scope',
  },
  {
    brandId: 'xingdaomeng',
    brandName: '星岛梦',
    code: 'nmw888',
    discountRate: 0.9,
    discountLabel: '新人注册9折',
    applicableScope: '新人注册适用，具体以结算页面为准',
    status: 'confirmed',
  },
  {
    brandId: 'feimao',
    brandName: '飞猫',
    code: 'flycat888',
    discountRate: null,
    discountLabel: '以结算页面显示为准',
    applicableScope: '具体折扣比例与适用套餐以官网结算页面为准',
    status: 'unconfirmed-scope',
  },
  {
    brandId: 'shanyue',
    brandName: '闪跃',
    code: 'kuaili',
    discountRate: null,
    discountLabel: '以结算页面显示为准',
    applicableScope: '具体折扣比例与适用套餐以官网结算页面为准',
    status: 'unconfirmed-scope',
  },
  {
    brandId: 'zhuguangyun',
    brandName: '逐光云',
    code: 'kxy80',
    discountRate: null,
    discountLabel: '以结算页面显示为准',
    applicableScope: '具体折扣比例与适用套餐以官网结算页面为准',
    status: 'unconfirmed-scope',
  },
  {
    brandId: 'shenxing',
    brandName: '神行加速',
    code: 'sx0077',
    discountRate: null,
    discountLabel: '以结算页面显示为准',
    applicableScope: '具体折扣比例与适用套餐以官网结算页面为准',
    status: 'unconfirmed-scope',
  },
  {
    brandId: 'huanqiuti',
    brandName: '环球梯',
    code: 'hq66',
    discountRate: null,
    discountLabel: '以结算页面显示为准',
    applicableScope: '具体折扣比例与适用套餐以官网结算页面为准',
    status: 'unconfirmed-scope',
  },
  {
    brandId: 'shandianshu',
    brandName: '闪电鼠',
    code: 'sd88',
    discountRate: null,
    discountLabel: '以结算页面显示为准',
    applicableScope: '具体折扣比例与适用套餐以官网结算页面为准',
    status: 'unconfirmed-scope',
  },
  {
    brandId: 'yunjiexian',
    brandName: '云界线',
    code: 'yjx888',
    discountRate: null,
    discountLabel: '以结算页面显示为准',
    applicableScope: '具体折扣比例与适用套餐以官网结算页面为准',
    status: 'unconfirmed-scope',
  },
];

export function getCouponByBrand(brandId: string): CouponEntry | undefined {
  return COUPONS.find((c) => c.brandId === brandId);
}
