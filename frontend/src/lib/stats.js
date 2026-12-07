export const sumBy = (rows) => {
  const t = {};
  ['reach', 'impressions', 'engagement', 'clicks', 'conversions', 'sales', 'expenses'].forEach((k) => { t[k] = rows.reduce((a, r) => a + (Number(r[k]) || 0), 0); });
  return t;
};
