import type { ExpenseItem, ReceiptDraft } from "../types/expense";
import { classifyCategory } from "../classifiers/categoryClassifier";
import { isDate } from "../utils/dateUtils";
import { LIMITS } from "../constants/limits";

function unique<T>(values: T[]): T | null {
  const candidates = [...new Set(values)];
  return candidates.length === 1 ? candidates[0] : null;
}

// 글자 사이 공백과 [라벨], 라벨: 형식을 함께 처리한다.
function labelPattern(labels: string[]): RegExp {
  const alternatives = [...labels]
    .sort((a, b) => b.length - a.length)
    .map((label) => [...label].join("\\s*"))
    .join("|");
  return new RegExp(`^\\s*\\[?\\s*(?:${alternatives})\\s*\\]?\\s*[:：]?\\s*`);
}

function readAmount(value: string): number | null {
  // 숫자가 여러 열로 나뉜 행은 합쳐서 금액으로 만들지 않는다.
  const match = value.trim().match(
    /^(?:[₩￦]\s*)?(\d{1,3}(?:,\d{3})+|\d{1,3}(?:\s+\d{3})+|\d+)\s*원?$/,
  );
  if (!match) return null;
  const amount = Number(match[1].replace(/[,\s]/g, ""));
  return Number.isInteger(amount) && amount > 0 && amount <= LIMITS.amount
    ? amount
    : null;
}

function readDates(value: string): string[] {
  return [...value.matchAll(
    /(?:^|[^\d])(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})(?!\d)(?:일)?/g,
  )].map((m) => `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`)
    .filter(isDate);
}

export function parseReceipt(text: string): ReceiptDraft {
  const normalized = text.normalize("NFKC").replace(/[‐‑‒–—−]/g, "-");
  const lines = normalized.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const warnings: string[] = [];
  const unsupported = /환불|승인\s*취소|취소\s*영수증|\bUSD\b|\bEUR\b|\$|€/i.test(normalized);

  // 매출일·결제일 라벨이 있으면 해당 날짜를 우선 사용한다.
  // 라벨은 있으나 읽지 못한 경우 다른 날짜로 임의 대체하지 않는다.
  const dateLabel = labelPattern(["매출일", "결제일시", "결제일", "거래일시", "거래일", "판매일"]);
  const labeledDates: string[] = [];
  let hasDateLabel = false;
  lines.forEach((line, i) => {
    if (!dateLabel.test(line)) return;
    hasDateLabel = true;
    const rest = line.replace(dateLabel, "").trim();
    labeledDates.push(...readDates(rest || lines[i + 1] || ""));
  });
  const paidAt = unique(hasDateLabel ? labeledDates : readDates(normalized)) ?? "";

  const totalLabel = labelPattern([
    "총결제금액", "총합계금액", "합계금액", "총금액", "총합계", "총액",
    "결제금액", "받을금액", "청구금액", "합계",
  ]);
  const amounts: number[] = [];
  lines.forEach((line, i) => {
    if (!totalLabel.test(line)) return;
    const rest = line.replace(totalLabel, "").trim();
    // 값이 없을 때만 바로 다음 줄을 확인한다. 세금·받은 금액은 탐색하지 않는다.
    const amount = readAmount(rest || lines[i + 1] || "");
    if (amount !== null) amounts.push(amount);
  });
  const total = unsupported ? null : unique(amounts);

  const merchantLabel = labelPattern(["상호명", "상호", "가맹점명", "매장명"]);
  const named: string[] = [];
  let hasMerchantLabel = false;
  const otherLabel = /^\[|^(?:사업자|주소|대표자|전화|TEL|매출일|결제일)/i;
  lines.forEach((line, i) => {
    if (!merchantLabel.test(line)) return;
    hasMerchantLabel = true;
    const candidate = (line.replace(merchantLabel, "").trim() || lines[i + 1] || "").trim();
    if (candidate && candidate.length <= 100 && !otherLabel.test(candidate)) named.push(candidate);
  });
  const header = lines.slice(0, 3).find((line) =>
    /^[가-힣A-Za-z][가-힣A-Za-z0-9 ·&()_-]{1,49}$/.test(line) &&
    !/(영\s*수\s*증|전표|고객|사업자|대표|주소|전화|상품|품명|번호|TEL)/i.test(line),
  );
  const merchant = hasMerchantLabel ? unique(named) ?? "" : header ?? "";

  // 품목은 명확한 '품목명 수량 행금액' 3열 형식만 추출한다.
  const items: ExpenseItem[] = [];
  for (const line of lines) {
    const m = line.match(/^([가-힣A-Za-z][가-힣A-Za-z ()·_-]{0,99})\s+(\d{1,4})\s+(\d[\d,]*)\s*원?$/);
    if (!m || /합계|총액|할인|세금|부가세|소계|결제|받은|받을|거스름|과세|면세/.test(m[1].replace(/\s/g, ""))) continue;
    const quantity = Number(m[2]);
    const amount = /^0+$/.test(m[3]) ? 0 : readAmount(m[3]);
    if (quantity > 0 && quantity <= LIMITS.quantity && amount !== null)
      items.push({ name: m[1].trim(), quantity, amount });
  }

  if (!merchant) warnings.push("사용처를 확인하지 못했습니다. 필요한 경우 직접 입력해 주세요.");
  if (!paidAt) warnings.push("결제일을 확정하지 못했습니다. 영수증의 날짜를 확인해 주세요.");
  if (total === null) warnings.push("결제 총액을 확정하지 못했습니다. 금액을 직접 확인해 주세요.");
  if (unsupported) warnings.push("환불·취소 또는 외화 영수증은 자동 처리 대상이 아닙니다.");
  if (items.length && total !== null && items.reduce((sum, item) => sum + (item.amount ?? 0), 0) !== total)
    warnings.push("품목 금액 합계와 결제 총액이 다릅니다. 할인 등을 확인해 주세요.");

  return {
    merchant, paidAt, total,
    category: classifyCategory(merchant + " " + items.map((item) => item.name).join(" ")),
    memo: "", items,
    reviewFields: ["merchant", "paidAt", "total", "category"], warnings,
  };
}