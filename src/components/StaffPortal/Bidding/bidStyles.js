import { IOS } from "../../../theme/ios";

export const STATUS_STYLE = {
  draft: { label: "Draft", bg: IOS.fill, fg: "#3A3A3C" },
  open: { label: "Open", bg: "#E8EFFF", fg: "#1D4ED8" },
  closed: { label: "Closed", bg: "#FFF1DC", fg: "#9A3B00" },
  published: { label: "Published", bg: "#E3F5E8", fg: "#1F6F35" },
};

export const RULE_LABELS = {
  seniority: "Seniority date",
  rank: "Rank",
  badge: "Badge number",
  name: "Name",
};

export const card = {
  bgcolor: IOS.surface,
  borderRadius: IOS.radius.card,
  boxShadow: IOS.shadow,
};
