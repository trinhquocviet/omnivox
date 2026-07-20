export interface AudioDesignOption {
  category: string;
  value: string;
  label: string;
  chineseLabel?: string;
  chineseValue?: string;
}

export const VOICE_DESIGN_OPTIONS: AudioDesignOption[] = [
  { category: 'Gender', value: 'male', label: 'Male', chineseLabel: '男', chineseValue: '男' },
  { category: 'Gender', value: 'female', label: 'Female', chineseLabel: '女', chineseValue: '女' },
  
  { category: 'Age', value: 'child', label: 'Child', chineseLabel: '儿童', chineseValue: '儿童' },
  { category: 'Age', value: 'teenager', label: 'Teenager', chineseLabel: '少年', chineseValue: '少年' },
  { category: 'Age', value: 'young adult', label: 'Young adult', chineseLabel: '青年', chineseValue: '青年' },
  { category: 'Age', value: 'middle-aged', label: 'Middle-aged', chineseLabel: '中年', chineseValue: '中年' },
  { category: 'Age', value: 'elderly', label: 'Elderly', chineseLabel: '老年', chineseValue: '老年' },
  
  { category: 'Pitch', value: 'very low pitch', label: 'Very low pitch', chineseLabel: '极低音调', chineseValue: '极低音调' },
  { category: 'Pitch', value: 'low pitch', label: 'Low pitch', chineseLabel: '低音调', chineseValue: '低音调' },
  { category: 'Pitch', value: 'moderate pitch', label: 'Moderate pitch', chineseLabel: '中音调', chineseValue: '中音调' },
  { category: 'Pitch', value: 'high pitch', label: 'High pitch', chineseLabel: '高音调', chineseValue: '高音调' },
  { category: 'Pitch', value: 'very high pitch', label: 'Very high pitch', chineseLabel: '极高音调', chineseValue: '极高音调' },
  
  { category: 'Style', value: 'whisper', label: 'Whisper', chineseLabel: '耳语', chineseValue: '耳语' },
  
  { category: 'English Accent', value: 'american accent', label: 'American accent' },
  { category: 'English Accent', value: 'british accent', label: 'British accent' },
  { category: 'English Accent', value: 'australian accent', label: 'Australian accent' },
  { category: 'English Accent', value: 'canadian accent', label: 'Canadian accent' },
  { category: 'English Accent', value: 'indian accent', label: 'Indian accent' },
  { category: 'English Accent', value: 'chinese accent', label: 'Chinese accent' },
  { category: 'English Accent', value: 'korean accent', label: 'Korean accent' },
  { category: 'English Accent', value: 'japanese accent', label: 'Japanese accent' },
  { category: 'English Accent', value: 'portuguese accent', label: 'Portuguese accent' },
  { category: 'English Accent', value: 'russian accent', label: 'Russian accent' },
  
  { category: 'Chinese Dialect', value: '河南话', label: '河南话 (Henan)' },
  { category: 'Chinese Dialect', value: '陕西话', label: '陕西话 (Shaanxi)' },
  { category: 'Chinese Dialect', value: '四川话', label: '四川话 (Sichuan)' },
  { category: 'Chinese Dialect', value: '贵州话', label: '贵州话 (Guizhou)' },
  { category: 'Chinese Dialect', value: '云南话', label: '云南话 (Yunnan)' },
  { category: 'Chinese Dialect', value: '桂林话', label: '桂林话 (Guilin)' },
  { category: 'Chinese Dialect', value: '济南话', label: '济南话 (Jinan)' },
  { category: 'Chinese Dialect', value: '石家庄话', label: '石家庄话 (Shijiazhuang)' },
  { category: 'Chinese Dialect', value: '甘肃话', label: '甘肃话 (Gansu)' },
  { category: 'Chinese Dialect', value: '宁夏话', label: '宁夏话 (Ningxia)' },
  { category: 'Chinese Dialect', value: '青岛话', label: '青岛话 (Qingdao)' },
  { category: 'Chinese Dialect', value: '东北话', label: '东北话 (Northeast)' },
];
