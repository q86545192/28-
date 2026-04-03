export type CopyStyle = "professional" | "friendly" | "fun";

export type CopyGuideCopy = {
  style: CopyStyle;
  text: string;
};

export type CopyCardItem = CopyGuideCopy & {
  styleLabel: string;
};

export type CopyGuideSubmitState = {
  canSubmit: boolean;
  buttonLabel: string;
  normalizedKeywords: string;
};

export type CopyGuideErrorAction = {
  canRetry: boolean;
  buttonLabel: string;
};

export function normalizeCopywritingKeywords(keywords: string): string {
  return keywords.replace(/\s+/g, " ").trim();
}

export function getCopyGuideSubmitState(
  keywords: string,
  isSubmitting: boolean,
): CopyGuideSubmitState {
  const normalizedKeywords = normalizeCopywritingKeywords(keywords);

  return {
    canSubmit: normalizedKeywords.length > 0 && !isSubmitting,
    buttonLabel: isSubmitting ? "生成中..." : "生成话术",
    normalizedKeywords,
  };
}

export function getCopyGuideErrorAction(
  keywords: string,
  isSubmitting: boolean,
): CopyGuideErrorAction {
  return {
    canRetry: normalizeCopywritingKeywords(keywords).length > 0 && !isSubmitting,
    buttonLabel: "重试",
  };
}

export function getCopyStyleLabel(style: CopyStyle): string {
  switch (style) {
    case "professional":
      return "专业";
    case "friendly":
      return "亲和";
    case "fun":
      return "趣味";
  }
}

export function toCopyCardItems(copies: CopyGuideCopy[]): CopyCardItem[] {
  return copies.map((copy) => ({
    ...copy,
    styleLabel: getCopyStyleLabel(copy.style),
  }));
}