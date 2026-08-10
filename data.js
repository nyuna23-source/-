/* ============================================================================
   data.js
   ----------------------------------------------------------------------------
   전국 주요 간호학과 보유 대학 입결(입시결과) 데이터
   - 대학명 / 지역 / 국공립·사립 여부 / 부속병원 보유 여부는 실제 사실관계를 반영했습니다.
   - 등급컷·백분위·경쟁률 등 "수치"는 공개된 특정 연도의 확정 공식 통계가 아니라,
     대학 서열 및 최근 간호학과 입시 동향을 참고하여 만든 예시/추정 데이터입니다.
     ⚠️ 실제 지원 시에는 반드시 대학어디가(adiga.kr) 및 각 대학 입학처 공식 자료로
        재확인해야 합니다. (각 카드/모달 하단에 원문 확인 링크를 제공합니다)
   ============================================================================ */

// 9등급제 누적 백분위 컷 (등급 경계값, 1등급 상단부터 누적 %)
const NINE_GRADE_CUM = [4, 11, 23, 40, 60, 77, 89, 96, 100];
// 2028학년도 대입부터 적용되는 5등급제 누적 백분위 컷
const FIVE_GRADE_CUM = [10, 34, 66, 90, 100];

/**
 * 9등급제 소수점 등급(예: 1.15)을 5등급제 환산 등급으로 근사 변환합니다.
 * 방법: 9등급제 등급 값을 "해당 등급 구간 내 위치"까지 고려해 누적 백분위(%)로 먼저 환산한 뒤,
 *       동일한 누적 백분위가 5등급제에서는 몇 등급대에 해당하는지를 다시 환산합니다.
 * ※ 교육부 공식 환산표가 아닌 통계적 추정 로직입니다. UI에는 항상 "추정치" 표기가 함께 노출됩니다.
 */
function convertNineToFiveGrade(grade9) {
  if (grade9 == null || isNaN(grade9)) return null;
  const g = Math.min(Math.max(grade9, 1), 9);
  const lower = Math.floor(g) - 1; // 0-indexed 하한 등급
  const frac = g - Math.floor(g);
  const prevCum = lower === 0 ? 0 : NINE_GRADE_CUM[lower - 1];
  const curCum = NINE_GRADE_CUM[lower];
  const percentile = prevCum + (curCum - prevCum) * frac;

  // percentile 위치가 5등급제 누적표의 어느 구간인지 탐색
  for (let i = 0; i < FIVE_GRADE_CUM.length; i++) {
    const prev5 = i === 0 ? 0 : FIVE_GRADE_CUM[i - 1];
    const cur5 = FIVE_GRADE_CUM[i];
    if (percentile <= cur5) {
      const within = (percentile - prev5) / (cur5 - prev5);
      return +Math.min(5, i + 1 + within).toFixed(2);
    }
  }
  return 5.0;
}

// 전국 간호학과 보유 대학 (18개교) — 실제 존재하는 대학/캠퍼스입니다.
const universities = [
  {
    id: 1, name: "서울대학교", region: "서울", regionGroup: "수도권", type: "국립",
    hasHospital: true, tags: ["국립대", "자대병원", "최상위권"],
    logoColor: "#1D3557",
    admission: {
      gyogwa: { label: "학생부교과", recruitCount: 8, competitionRate: "4.2:1",
        years: { "2024": 1.12, "2025": 1.10, "2026": 1.08 } },
      jonghap: { label: "학생부종합(일반전형)", recruitCount: 22, competitionRate: "6.8:1",
        years: { "2024": 1.35, "2025": 1.30, "2026": 1.28 } },
      jeongsi: { label: "정시(수능)", recruitCount: 12, competitionRate: "3.9:1",
        years: { "2024": 95.8, "2025": 96.2, "2026": 96.5 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)"],
      ratio: { 국어: 25, 수학: 25, 영어: 20, 탐구: 30 },
      method: "전 과목 석차등급 반영, 진로선택과목은 성취도(A/B/C)를 등급으로 환산하여 반영",
      note: "정시는 수능 국어·수학·영어·탐구(2과목) 표준점수 활용, 영어는 등급별 감산"
    },
    adigaUrl: "https://www.adiga.kr"
  },
  {
    id: 2, name: "연세대학교(신촌)", region: "서울", regionGroup: "수도권", type: "사립",
    hasHospital: true, tags: ["사립대", "자대병원(세브란스)", "최상위권"],
    logoColor: "#003876",
    admission: {
      gyogwa: { label: "학생부교과(추천형)", recruitCount: 10, competitionRate: "5.1:1",
        years: { "2024": 1.20, "2025": 1.18, "2026": 1.15 } },
      jonghap: { label: "학생부종합(활동우수형)", recruitCount: 25, competitionRate: "9.4:1",
        years: { "2024": 1.55, "2025": 1.48, "2026": 1.42 } },
      jeongsi: { label: "정시(수능)", recruitCount: 15, competitionRate: "4.5:1",
        years: { "2024": 94.9, "2025": 95.3, "2026": 95.6 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)"],
      ratio: { 국어: 30, 수학: 20, 영어: 20, 탐구: 30 },
      method: "학년별 반영 비율 동일(1:1:1), 전 과목 석차등급 반영",
      note: "정시는 수능 4개 영역 백분위 활용, 인문/자연 구분 없이 통합 산출"
    },
    adigaUrl: "https://www.adiga.kr"
  },
  {
    id: 3, name: "고려대학교", region: "서울", regionGroup: "수도권", type: "사립",
    hasHospital: true, tags: ["사립대", "자대병원", "최상위권"],
    logoColor: "#8B0000",
    admission: {
      gyogwa: { label: "학교추천전형", recruitCount: 9, competitionRate: "4.8:1",
        years: { "2024": 1.25, "2025": 1.22, "2026": 1.19 } },
      jonghap: { label: "학업우수형", recruitCount: 20, competitionRate: "8.7:1",
        years: { "2024": 1.60, "2025": 1.52, "2026": 1.47 } },
      jeongsi: { label: "정시(수능)", recruitCount: 14, competitionRate: "4.1:1",
        years: { "2024": 94.5, "2025": 94.9, "2026": 95.2 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)", "한국사"],
      ratio: { 국어: 25, 수학: 25, 영어: 25, 탐구: 25 },
      method: "전 과목 석차등급 반영, 한국사는 감점 방식으로 별도 반영",
      note: "정시는 수능 백분위 기반, 영어·한국사는 등급별 가감점"
    },
    adigaUrl: "https://www.adiga.kr"
  },
  {
    id: 4, name: "이화여자대학교", region: "서울", regionGroup: "수도권", type: "사립",
    hasHospital: true, tags: ["사립대", "여자대학", "자대병원"],
    logoColor: "#00693E",
    admission: {
      gyogwa: { label: "학생부교과(고교추천)", recruitCount: 15, competitionRate: "5.5:1",
        years: { "2024": 1.30, "2025": 1.27, "2026": 1.24 } },
      jonghap: { label: "미래인재전형", recruitCount: 30, competitionRate: "7.9:1",
        years: { "2024": 1.65, "2025": 1.58, "2026": 1.54 } },
      jeongsi: { label: "정시(수능)", recruitCount: 18, competitionRate: "3.6:1",
        years: { "2024": 93.4, "2025": 93.8, "2026": 94.1 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)"],
      ratio: { 국어: 20, 수학: 30, 영어: 20, 탐구: 30 },
      method: "자연계열 특성상 수학·탐구 비중 상향, 전 과목 석차등급 반영",
      note: "정시는 수능 백분위 활용, 자연계열 수학(미적분/기하) 필수 응시"
    },
    adigaUrl: "https://www.adiga.kr"
  },
  {
    id: 5, name: "중앙대학교", region: "서울", regionGroup: "수도권", type: "사립",
    hasHospital: true, tags: ["사립대", "자대병원", "수도권 인기학과"],
    logoColor: "#004098",
    admission: {
      gyogwa: { label: "학생부교과(지역균형)", recruitCount: 18, competitionRate: "6.9:1",
        years: { "2024": 1.55, "2025": 1.50, "2026": 1.46 } },
      jonghap: { label: "CAU탐구형인재", recruitCount: 28, competitionRate: "10.2:1",
        years: { "2024": 1.90, "2025": 1.82, "2026": 1.76 } },
      jeongsi: { label: "정시(수능)", recruitCount: 20, competitionRate: "5.0:1",
        years: { "2024": 91.5, "2025": 92.0, "2026": 92.4 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)"],
      ratio: { 국어: 25, 수학: 25, 영어: 25, 탐구: 25 },
      method: "전 과목 석차등급 반영, 진로선택과목 성취도 A=1등급 환산",
      note: "정시는 수능 백분위 합산, 영어는 등급별 환산점수 가산"
    },
    adigaUrl: "https://www.adiga.kr"
  },
  {
    id: 6, name: "경희대학교", region: "서울", regionGroup: "수도권", type: "사립",
    hasHospital: true, tags: ["사립대", "자대병원(경희의료원)"],
    logoColor: "#6A1B9A",
    admission: {
      gyogwa: { label: "학생부교과(지역균형)", recruitCount: 16, competitionRate: "6.3:1",
        years: { "2024": 1.60, "2025": 1.55, "2026": 1.50 } },
      jonghap: { label: "네오르네상스전형", recruitCount: 24, competitionRate: "9.8:1",
        years: { "2024": 1.95, "2025": 1.87, "2026": 1.80 } },
      jeongsi: { label: "정시(수능)", recruitCount: 22, competitionRate: "4.7:1",
        years: { "2024": 90.8, "2025": 91.3, "2026": 91.7 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)"],
      ratio: { 국어: 30, 수학: 20, 영어: 20, 탐구: 30 },
      method: "전 과목 석차등급 반영, 학년별 가중치 없음(동일 비율)",
      note: "정시는 수능 백분위 활용, 탐구 2과목 평균 반영"
    },
    adigaUrl: "https://www.adiga.kr"
  },
  {
    id: 7, name: "한양대학교", region: "서울", regionGroup: "수도권", type: "사립",
    hasHospital: true, tags: ["사립대", "자대병원"],
    logoColor: "#0E4A84",
    admission: {
      gyogwa: { label: "학생부교과(지역균형)", recruitCount: 12, competitionRate: "7.1:1",
        years: { "2024": 1.45, "2025": 1.40, "2026": 1.36 } },
      jonghap: { label: "학생부종합(일반)", recruitCount: 20, competitionRate: "11.5:1",
        years: { "2024": 1.75, "2025": 1.68, "2026": 1.63 } },
      jeongsi: { label: "정시(수능)", recruitCount: 16, competitionRate: "4.9:1",
        years: { "2024": 92.6, "2025": 93.0, "2026": 93.3 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)"],
      ratio: { 국어: 25, 수학: 30, 영어: 20, 탐구: 25 },
      method: "전 과목 석차등급 반영",
      note: "정시는 수능 백분위 활용, 수학 가중치 소폭 상향"
    },
    adigaUrl: "https://www.adiga.kr"
  },
  {
    id: 8, name: "아주대학교", region: "경기(수원)", regionGroup: "수도권", type: "사립",
    hasHospital: true, tags: ["사립대", "자대병원", "경기권"],
    logoColor: "#00529B",
    admission: {
      gyogwa: { label: "학생부교과(교과우수자)", recruitCount: 20, competitionRate: "6.0:1",
        years: { "2024": 1.70, "2025": 1.65, "2026": 1.60 } },
      jonghap: { label: "ACE전형(종합)", recruitCount: 22, competitionRate: "8.5:1",
        years: { "2024": 2.05, "2025": 1.96, "2026": 1.90 } },
      jeongsi: { label: "정시(수능)", recruitCount: 18, competitionRate: "4.2:1",
        years: { "2024": 89.7, "2025": 90.2, "2026": 90.6 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)"],
      ratio: { 국어: 25, 수학: 25, 영어: 25, 탐구: 25 },
      method: "전 과목 석차등급 반영, 진로선택과목 별도 정성평가 반영",
      note: "정시는 수능 백분위 활용"
    },
    adigaUrl: "https://www.adiga.kr"
  },
  {
    id: 9, name: "인하대학교", region: "인천", regionGroup: "수도권", type: "사립",
    hasHospital: true, tags: ["사립대", "자대병원", "인천권"],
    logoColor: "#004B93",
    admission: {
      gyogwa: { label: "학생부교과(인하미래인재)", recruitCount: 24, competitionRate: "5.8:1",
        years: { "2024": 1.85, "2025": 1.78, "2026": 1.72 } },
      jonghap: { label: "학생부종합(인하미래인재II)", recruitCount: 18, competitionRate: "7.6:1",
        years: { "2024": 2.15, "2025": 2.05, "2026": 1.98 } },
      jeongsi: { label: "정시(수능)", recruitCount: 20, competitionRate: "3.8:1",
        years: { "2024": 88.5, "2025": 89.1, "2026": 89.5 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)"],
      ratio: { 국어: 30, 수학: 25, 영어: 20, 탐구: 25 },
      method: "전 과목 석차등급 반영",
      note: "정시는 수능 백분위 활용, 영어 등급별 가산점 부여"
    },
    adigaUrl: "https://www.adiga.kr"
  },
  {
    id: 10, name: "가천대학교", region: "경기(성남)", regionGroup: "수도권", type: "사립",
    hasHospital: true, tags: ["사립대", "자대병원(길병원)", "경기권"],
    logoColor: "#8C1D40",
    admission: {
      gyogwa: { label: "학생부교과(가천바람개비1)", recruitCount: 26, competitionRate: "5.4:1",
        years: { "2024": 1.95, "2025": 1.88, "2026": 1.82 } },
      jonghap: { label: "가천바람개비2(종합)", recruitCount: 20, competitionRate: "7.2:1",
        years: { "2024": 2.25, "2025": 2.16, "2026": 2.08 } },
      jeongsi: { label: "정시(수능)", recruitCount: 24, competitionRate: "3.5:1",
        years: { "2024": 87.6, "2025": 88.2, "2026": 88.7 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)"],
      ratio: { 국어: 25, 수학: 25, 영어: 25, 탐구: 25 },
      method: "전 과목 석차등급 반영",
      note: "정시는 수능 백분위 활용"
    },
    adigaUrl: "https://www.adiga.kr"
  },
  {
    id: 11, name: "연세대학교(미래캠퍼스)", region: "강원(원주)", regionGroup: "지방", type: "사립",
    hasHospital: true, tags: ["사립대", "자대병원(원주세브란스)", "지방 거점"],
    logoColor: "#003876",
    admission: {
      gyogwa: { label: "학생부교과(교과우수자)", recruitCount: 22, competitionRate: "5.0:1",
        years: { "2024": 1.75, "2025": 1.70, "2026": 1.66 } },
      jonghap: { label: "학생부종합(학교생활우수자)", recruitCount: 16, competitionRate: "6.8:1",
        years: { "2024": 2.05, "2025": 1.96, "2026": 1.90 } },
      jeongsi: { label: "정시(수능)", recruitCount: 16, competitionRate: "3.3:1",
        years: { "2024": 87.2, "2025": 87.8, "2026": 88.3 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)"],
      ratio: { 국어: 25, 수학: 25, 영어: 25, 탐구: 25 },
      method: "전 과목 석차등급 반영",
      note: "정시는 수능 백분위 활용"
    },
    adigaUrl: "https://www.adiga.kr"
  },
  {
    id: 12, name: "강원대학교", region: "강원(춘천)", regionGroup: "지방", type: "국립",
    hasHospital: true, tags: ["국립대", "자대병원", "지방 거점 국립대"],
    logoColor: "#00447C",
    admission: {
      gyogwa: { label: "학생부교과(일반전형)", recruitCount: 28, competitionRate: "4.6:1",
        years: { "2024": 2.10, "2025": 2.02, "2026": 1.95 } },
      jonghap: { label: "미래인재전형(종합)", recruitCount: 14, competitionRate: "6.1:1",
        years: { "2024": 2.35, "2025": 2.25, "2026": 2.18 } },
      jeongsi: { label: "정시(수능)", recruitCount: 20, competitionRate: "3.1:1",
        years: { "2024": 84.5, "2025": 85.2, "2026": 85.8 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)"],
      ratio: { 국어: 30, 수학: 20, 영어: 20, 탐구: 30 },
      method: "전 과목 석차등급 반영, 국립대 특성상 지역인재전형 별도 운영",
      note: "정시는 수능 백분위 활용, 지역인재전형 별도 트랙 존재"
    },
    adigaUrl: "https://www.adiga.kr"
  },
  {
    id: 13, name: "충남대학교", region: "대전", regionGroup: "지방", type: "국립",
    hasHospital: true, tags: ["국립대", "자대병원", "지방 거점 국립대"],
    logoColor: "#003764",
    admission: {
      gyogwa: { label: "학생부교과(일반전형)", recruitCount: 24, competitionRate: "5.2:1",
        years: { "2024": 1.90, "2025": 1.83, "2026": 1.77 } },
      jonghap: { label: "PRISM인재전형(종합)", recruitCount: 16, competitionRate: "7.0:1",
        years: { "2024": 2.20, "2025": 2.10, "2026": 2.02 } },
      jeongsi: { label: "정시(수능)", recruitCount: 18, competitionRate: "3.4:1",
        years: { "2024": 86.8, "2025": 87.4, "2026": 87.9 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)"],
      ratio: { 국어: 25, 수학: 25, 영어: 25, 탐구: 25 },
      method: "전 과목 석차등급 반영, 지역인재전형 별도 운영",
      note: "정시는 수능 백분위 활용"
    },
    adigaUrl: "https://www.adiga.kr"
  },
  {
    id: 14, name: "충북대학교", region: "충북(청주)", regionGroup: "지방", type: "국립",
    hasHospital: true, tags: ["국립대", "자대병원", "지방 거점 국립대"],
    logoColor: "#002F6C",
    admission: {
      gyogwa: { label: "학생부교과(일반전형)", recruitCount: 20, competitionRate: "4.4:1",
        years: { "2024": 2.05, "2025": 1.97, "2026": 1.90 } },
      jonghap: { label: "학생부종합(개신전형)", recruitCount: 12, competitionRate: "6.3:1",
        years: { "2024": 2.30, "2025": 2.20, "2026": 2.12 } },
      jeongsi: { label: "정시(수능)", recruitCount: 16, competitionRate: "3.0:1",
        years: { "2024": 84.9, "2025": 85.5, "2026": 86.0 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)"],
      ratio: { 국어: 25, 수학: 25, 영어: 25, 탐구: 25 },
      method: "전 과목 석차등급 반영, 지역인재전형 별도 운영",
      note: "정시는 수능 백분위 활용"
    },
    adigaUrl: "https://www.adiga.kr"
  },
  {
    id: 15, name: "순천향대학교", region: "충남(아산)", regionGroup: "지방", type: "사립",
    hasHospital: true, tags: ["사립대", "자대병원", "간호학과 전통 강세"],
    logoColor: "#1B5E20",
    admission: {
      gyogwa: { label: "학생부교과(일반학생)", recruitCount: 30, competitionRate: "4.0:1",
        years: { "2024": 2.30, "2025": 2.22, "2026": 2.15 } },
      jonghap: { label: "학생부종합(SCH인재)", recruitCount: 20, competitionRate: "5.5:1",
        years: { "2024": 2.55, "2025": 2.45, "2026": 2.36 } },
      jeongsi: { label: "정시(수능)", recruitCount: 22, competitionRate: "2.9:1",
        years: { "2024": 82.4, "2025": 83.1, "2026": 83.7 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)"],
      ratio: { 국어: 25, 수학: 25, 영어: 25, 탐구: 25 },
      method: "전 과목 석차등급 반영",
      note: "정시는 수능 백분위 활용, 간호학과 정원 규모가 큰 편"
    },
    adigaUrl: "https://www.adiga.kr"
  },
  {
    id: 16, name: "부산대학교", region: "부산", regionGroup: "지방", type: "국립",
    hasHospital: true, tags: ["국립대", "자대병원", "영남권 거점 국립대"],
    logoColor: "#00205B",
    admission: {
      gyogwa: { label: "학생부교과(지역인재)", recruitCount: 26, competitionRate: "5.6:1",
        years: { "2024": 1.80, "2025": 1.73, "2026": 1.67 } },
      jonghap: { label: "학생부종합(일반전형)", recruitCount: 18, competitionRate: "7.4:1",
        years: { "2024": 2.10, "2025": 2.00, "2026": 1.93 } },
      jeongsi: { label: "정시(수능)", recruitCount: 20, competitionRate: "3.6:1",
        years: { "2024": 88.9, "2025": 89.4, "2026": 89.9 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)"],
      ratio: { 국어: 25, 수학: 25, 영어: 25, 탐구: 25 },
      method: "전 과목 석차등급 반영, 지역인재전형 비중 높음",
      note: "정시는 수능 백분위 활용"
    },
    adigaUrl: "https://www.adiga.kr"
  },
  {
    id: 17, name: "경북대학교", region: "대구", regionGroup: "지방", type: "국립",
    hasHospital: true, tags: ["국립대", "자대병원", "영남권 거점 국립대"],
    logoColor: "#8B1A1A",
    admission: {
      gyogwa: { label: "학생부교과(지역인재)", recruitCount: 24, competitionRate: "5.3:1",
        years: { "2024": 1.85, "2025": 1.78, "2026": 1.72 } },
      jonghap: { label: "학생부종합(일반학생)", recruitCount: 16, competitionRate: "6.9:1",
        years: { "2024": 2.15, "2025": 2.05, "2026": 1.98 } },
      jeongsi: { label: "정시(수능)", recruitCount: 18, competitionRate: "3.4:1",
        years: { "2024": 88.1, "2025": 88.7, "2026": 89.2 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)"],
      ratio: { 국어: 25, 수학: 25, 영어: 25, 탐구: 25 },
      method: "전 과목 석차등급 반영, 지역인재전형 비중 높음",
      note: "정시는 수능 백분위 활용"
    },
    adigaUrl: "https://www.adiga.kr"
  },
  {
    id: 18, name: "전남대학교", region: "광주", regionGroup: "지방", type: "국립",
    hasHospital: true, tags: ["국립대", "자대병원", "호남권 거점 국립대"],
    logoColor: "#004B87",
    admission: {
      gyogwa: { label: "학생부교과(지역인재)", recruitCount: 22, competitionRate: "4.8:1",
        years: { "2024": 1.95, "2025": 1.88, "2026": 1.81 } },
      jonghap: { label: "학생부종합(고교생활우수자)", recruitCount: 14, competitionRate: "6.2:1",
        years: { "2024": 2.25, "2025": 2.15, "2026": 2.08 } },
      jeongsi: { label: "정시(수능)", recruitCount: 16, competitionRate: "3.2:1",
        years: { "2024": 86.3, "2025": 86.9, "2026": 87.4 } }
    },
    subjectReflection: {
      subjects: ["국어", "수학", "영어", "사회/과학(탐구)"],
      ratio: { 국어: 25, 수학: 25, 영어: 25, 탐구: 25 },
      method: "전 과목 석차등급 반영, 지역인재전형 비중 높음",
      note: "정시는 수능 백분위 활용"
    },
    adigaUrl: "https://www.adiga.kr"
  }
];
