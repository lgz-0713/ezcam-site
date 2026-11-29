/* EZCAM-Bench Leaderboard - the data behind index.html. Edit by hand; the page sorts and ranks by itself.
 *
 * Top level
 *   updated       "YYYY-MM-DD", shown as "Last updated"
 *   eval_version  protocol / evaluator version shown in the footer
 *   request_api   where the request form on submit/ sends its JSON (POST <request_api>/request); same-origin path
 *   contact       e-mail address for questions (shown on both pages)
 *   columns       table columns in order; the FIRST one (overall = Gain) is the ranking key.
 *                 key / label / hint (tooltip) / decimals / higher_is_better / format: "percent" (value 0..1 shown as %)
 *   rows          one object per model (order does not matter):
 *     model_name  required, shown in bold
 *     team        required
 *     date        optional "YYYY-MM-DD" (evaluation date)
 *     links       optional { paper, code, model } - URLs; missing ones are simply not shown
 *     badge       optional short label, e.g. "Reference \u00b7 paper evaluation" or "Verified by organisers"
 *     note        optional, tooltip on the badge and a line in the expanded row
 *     scores      { overall, seen, unseen, auc, sr03, sr05, g_end, episodes } on the 54 leaderboard episodes
 *                 (sr03 / sr05 as fractions 0..1, e.g. 0.7407 = 74.07 %). Optional: all49_gain, all49_auc,
 *                 all49_sr03, all49_sr05, all49_g_end = numbers over all 49 scenes from the paper (separate line).
 *                 Missing values show as "-". Negative values are fine.
 *     per_env     optional list, one per environment: { env, split: "seen"|"unseen", score (= Gain),
 *                 metrics: { episodes, auc, sr03, sr05, g_end } } - shown as a text table when a row is expanded.
 *   Text values must not contain a bare " (write \" ) - or use the other quote style.
 */
window.EZLB_DATA = {
  updated: "2026-11-13",
  eval_version: "ezcam-bench-pf41-9env-v1",
  contact: "qinxukun@pjlab.org.cn",
  request_api: "https://lb.openfly.art:8443",   // submit/ POSTs the request form to <request_api>/request (backend on the VPS)
  columns: [
    { key: "overall", label: "Gain", decimals: 3, higher_is_better: true, hint: "Best frame score in the episode minus the start frame score, mean over the 54 episodes" },
    { key: "seen", label: "Seen", decimals: 3, higher_is_better: true, hint: "Gain over the 18 seen-environment episodes" },
    { key: "unseen", label: "Unseen", decimals: 3, higher_is_better: true, hint: "Gain over the 36 unseen-environment episodes" },
    { key: "auc", label: "AUC", decimals: 3, higher_is_better: true, hint: "Mean over the 40 requests of the best-so-far gain" },
    { key: "sr03", label: "SR@0.3", decimals: 1, higher_is_better: true, format: "percent", hint: "Share of episodes whose best gain reaches 0.3" },
    { key: "sr05", label: "SR@0.5", decimals: 1, higher_is_better: true, format: "percent", hint: "Share of episodes whose best gain reaches 0.5" },
  ],
  rows: [
    {
      model_name: "EZCAM-Policy",
      team: "EZCAM",
      date: "2026-11-13",
      links: {},
      badge: "Reference \u00b7 paper evaluation",
      note: "Evaluated by the EZCAM-Bench team for the paper, restricted to the 54 leaderboard episodes (PF41). All-49-scene numbers = paper Table 1.",
      scores: { overall: 0.7877, seen: 1.1356, unseen: 0.6137, auc: 0.5983, sr03: 0.7407, sr05: 0.5556, g_end: 0.1361, episodes: 54, all49_gain: 0.5126, all49_auc: 0.3857, all49_sr03: 0.578, all49_g_end: -0.3653 },
      per_env: [
        { env: "re9-scene31", split: "seen", score: 1.3723, metrics: { episodes: 6, auc: 1.0033, sr03: 1, sr05: 0.8333, g_end: 1.1179 } },
        { env: "b1-xiaoxitian-zhaojinghu", split: "seen", score: 1.1439, metrics: { episodes: 6, auc: 0.9734, sr03: 1, sr05: 1, g_end: 0.6522 } },
        { env: "b1-pansidong", split: "seen", score: 0.8907, metrics: { episodes: 6, auc: 0.7378, sr03: 0.8333, sr05: 0.6667, g_end: -0.1063 } },
        { env: "ply910_park_bench", split: "unseen", score: 1.2137, metrics: { episodes: 6, auc: 1.0256, sr03: 1, sr05: 0.6667, g_end: 0.2959 } },
        { env: "ply910_everest_drive", split: "unseen", score: 0.5635, metrics: { episodes: 6, auc: 0.3624, sr03: 0.5, sr05: 0.5, g_end: -0.097 } },
        { env: "fo-dataset-playroom", split: "unseen", score: 0.5134, metrics: { episodes: 6, auc: 0.2865, sr03: 0.6667, sr05: 0.3333, g_end: -0.2706 } },
        { env: "interior-0042-839881", split: "unseen", score: 0.5105, metrics: { episodes: 6, auc: 0.3966, sr03: 0.6667, sr05: 0.3333, g_end: 0.0278 } },
        { env: "interior-0007-840137", split: "unseen", score: 0.4794, metrics: { episodes: 6, auc: 0.3289, sr03: 0.5, sr05: 0.3333, g_end: -0.117 } },
        { env: "interior-0032-839877", split: "unseen", score: 0.4017, metrics: { episodes: 6, auc: 0.2698, sr03: 0.5, sr05: 0.3333, g_end: -0.2778 } },
      ],
    },
    {
      model_name: "DualVLN",
      team: "baseline (EZCAM-trained feature adapter)",
      date: "2026-11-13",
      links: {},
      badge: "Reference \u00b7 paper evaluation",
      note: "Evaluated by the EZCAM-Bench team for the paper, restricted to the 54 leaderboard episodes (PF41). All-49-scene numbers = paper Table 1.",
      scores: { overall: 0.4557, seen: 0.9807, unseen: 0.1933, auc: 0.3846, sr03: 0.4444, sr05: 0.3333, g_end: -0.4781, episodes: 54, all49_gain: 0.2817, all49_auc: 0.2438, all49_sr03: 0.306, all49_g_end: -0.4196 },
      per_env: [
        { env: "re9-scene31", split: "seen", score: 1.0587, metrics: { episodes: 6, auc: 0.8742, sr03: 0.6667, sr05: 0.6667, g_end: 0.3216 } },
        { env: "b1-xiaoxitian-zhaojinghu", split: "seen", score: 1.0773, metrics: { episodes: 6, auc: 0.8571, sr03: 1, sr05: 1, g_end: 0.0094 } },
        { env: "b1-pansidong", split: "seen", score: 0.806, metrics: { episodes: 6, auc: 0.6699, sr03: 0.8333, sr05: 0.6667, g_end: -1.1008 } },
        { env: "ply910_park_bench", split: "unseen", score: 0.5893, metrics: { episodes: 6, auc: 0.5246, sr03: 0.8333, sr05: 0.5, g_end: -0.1395 } },
        { env: "ply910_everest_drive", split: "unseen", score: 0.1563, metrics: { episodes: 6, auc: 0.1467, sr03: 0.1667, sr05: 0, g_end: -1.1846 } },
        { env: "fo-dataset-playroom", split: "unseen", score: 0.2092, metrics: { episodes: 6, auc: 0.1938, sr03: 0.3333, sr05: 0.1667, g_end: -0.6426 } },
        { env: "interior-0042-839881", split: "unseen", score: 0.0368, metrics: { episodes: 6, auc: 0.0368, sr03: 0, sr05: 0, g_end: -0.725 } },
        { env: "interior-0007-840137", split: "unseen", score: 0.1456, metrics: { episodes: 6, auc: 0.1363, sr03: 0.1667, sr05: 0, g_end: -0.4612 } },
        { env: "interior-0032-839877", split: "unseen", score: 0.0224, metrics: { episodes: 6, auc: 0.022, sr03: 0, sr05: 0, g_end: -0.3801 } },
      ],
    },
    {
      model_name: "StreamVLN",
      team: "baseline (EZCAM-trained feature adapter)",
      date: "2026-11-13",
      links: {},
      badge: "Reference \u00b7 paper evaluation",
      note: "Evaluated by the EZCAM-Bench team for the paper, restricted to the 54 leaderboard episodes (PF41). All-49-scene numbers = paper Table 1.",
      scores: { overall: 0.33, seen: 0.5039, unseen: 0.2431, auc: 0.2536, sr03: 0.3519, sr05: 0.2593, g_end: -0.2482, episodes: 54, all49_gain: 0.2637, all49_auc: 0.2159, all49_sr03: 0.32, all49_g_end: -0.3563 },
      per_env: [
        { env: "re9-scene31", split: "seen", score: 0.9115, metrics: { episodes: 6, auc: 0.5458, sr03: 0.8333, sr05: 0.6667, g_end: 0.4164 } },
        { env: "b1-xiaoxitian-zhaojinghu", split: "seen", score: 0.4157, metrics: { episodes: 6, auc: 0.2801, sr03: 0.5, sr05: 0.5, g_end: 0.0686 } },
        { env: "b1-pansidong", split: "seen", score: 0.1846, metrics: { episodes: 6, auc: 0.1674, sr03: 0.1667, sr05: 0.1667, g_end: -0.8338 } },
        { env: "ply910_park_bench", split: "unseen", score: 0.2399, metrics: { episodes: 6, auc: 0.2156, sr03: 0.3333, sr05: 0.1667, g_end: -0.5655 } },
        { env: "ply910_everest_drive", split: "unseen", score: 0.4904, metrics: { episodes: 6, auc: 0.3675, sr03: 0.6667, sr05: 0.5, g_end: -0.0501 } },
        { env: "fo-dataset-playroom", split: "unseen", score: 0.1039, metrics: { episodes: 6, auc: 0.1032, sr03: 0, sr05: 0, g_end: -0.1479 } },
        { env: "interior-0042-839881", split: "unseen", score: 0.2355, metrics: { episodes: 6, auc: 0.2282, sr03: 0.1667, sr05: 0.1667, g_end: -0.3958 } },
        { env: "interior-0007-840137", split: "unseen", score: 0.2985, metrics: { episodes: 6, auc: 0.2855, sr03: 0.3333, sr05: 0.1667, g_end: 0.0007 } },
        { env: "interior-0032-839877", split: "unseen", score: 0.0901, metrics: { episodes: 6, auc: 0.0893, sr03: 0.1667, sr05: 0, g_end: -0.726 } },
      ],
    },
    {
      model_name: "Uni-NaVid",
      team: "baseline (EZCAM-trained feature adapter)",
      date: "2026-11-13",
      links: {},
      badge: "Reference \u00b7 paper evaluation",
      note: "Evaluated by the EZCAM-Bench team for the paper, restricted to the 54 leaderboard episodes (PF41). All-49-scene numbers = paper Table 1.",
      scores: { overall: 0.2349, seen: 0.3757, unseen: 0.1645, auc: 0.1911, sr03: 0.3148, sr05: 0.1111, g_end: -0.2437, episodes: 54, all49_gain: 0.2302, all49_auc: 0.1861, all49_sr03: 0.316, all49_g_end: -0.2227 },
      per_env: [
        { env: "re9-scene31", split: "seen", score: 0.2527, metrics: { episodes: 6, auc: 0.1995, sr03: 0.3333, sr05: 0.1667, g_end: -0.1944 } },
        { env: "b1-xiaoxitian-zhaojinghu", split: "seen", score: 0.4274, metrics: { episodes: 6, auc: 0.2628, sr03: 0.5, sr05: 0.1667, g_end: 0.0453 } },
        { env: "b1-pansidong", split: "seen", score: 0.447, metrics: { episodes: 6, auc: 0.3564, sr03: 0.6667, sr05: 0.5, g_end: -0.3031 } },
        { env: "ply910_park_bench", split: "unseen", score: 0.3154, metrics: { episodes: 6, auc: 0.2867, sr03: 0.5, sr05: 0.1667, g_end: 0.0136 } },
        { env: "ply910_everest_drive", split: "unseen", score: 0.1884, metrics: { episodes: 6, auc: 0.1692, sr03: 0.1667, sr05: 0, g_end: -0.4261 } },
        { env: "fo-dataset-playroom", split: "unseen", score: 0.014, metrics: { episodes: 6, auc: 0.0125, sr03: 0, sr05: 0, g_end: -0.4781 } },
        { env: "interior-0042-839881", split: "unseen", score: 0.0818, metrics: { episodes: 6, auc: 0.081, sr03: 0, sr05: 0, g_end: -0.3104 } },
        { env: "interior-0007-840137", split: "unseen", score: 0.3016, metrics: { episodes: 6, auc: 0.2877, sr03: 0.5, sr05: 0, g_end: -0.2132 } },
        { env: "interior-0032-839877", split: "unseen", score: 0.0856, metrics: { episodes: 6, auc: 0.0642, sr03: 0.1667, sr05: 0, g_end: -0.3267 } },
      ],
    },
    {
      model_name: "NavGPT-2",
      team: "baseline (EZCAM-trained feature adapter)",
      date: "2026-11-13",
      links: {},
      badge: "Reference \u00b7 paper evaluation",
      note: "Evaluated by the EZCAM-Bench team for the paper, restricted to the 54 leaderboard episodes (PF41). All-49-scene numbers = paper Table 1.",
      scores: { overall: 0.2431, seen: 0.552, unseen: 0.0886, auc: 0.2073, sr03: 0.2593, sr05: 0.1852, g_end: -0.2345, episodes: 54, all49_gain: 0.2171, all49_auc: 0.1841, all49_sr03: 0.276, all49_g_end: -0.3392 },
      per_env: [
        { env: "re9-scene31", split: "seen", score: 0.3467, metrics: { episodes: 6, auc: 0.2915, sr03: 0.5, sr05: 0.1667, g_end: -0.217 } },
        { env: "b1-xiaoxitian-zhaojinghu", split: "seen", score: 0.5354, metrics: { episodes: 6, auc: 0.4855, sr03: 0.8333, sr05: 0.6667, g_end: -0.0497 } },
        { env: "b1-pansidong", split: "seen", score: 0.7738, metrics: { episodes: 6, auc: 0.5605, sr03: 0.6667, sr05: 0.6667, g_end: 0.3017 } },
        { env: "ply910_park_bench", split: "unseen", score: 0.2354, metrics: { episodes: 6, auc: 0.2354, sr03: 0.1667, sr05: 0.1667, g_end: 0.0745 } },
        { env: "ply910_everest_drive", split: "unseen", score: 0.1874, metrics: { episodes: 6, auc: 0.1842, sr03: 0.1667, sr05: 0, g_end: -1.29 } },
        { env: "fo-dataset-playroom", split: "unseen", score: 0, metrics: { episodes: 6, auc: 0, sr03: 0, sr05: 0, g_end: -0.1209 } },
        { env: "interior-0042-839881", split: "unseen", score: 0.0546, metrics: { episodes: 6, auc: 0.0546, sr03: 0, sr05: 0, g_end: -0.165 } },
        { env: "interior-0007-840137", split: "unseen", score: 0.054, metrics: { episodes: 6, auc: 0.0539, sr03: 0, sr05: 0, g_end: -0.1955 } },
        { env: "interior-0032-839877", split: "unseen", score: 0.0003, metrics: { episodes: 6, auc: 0.0003, sr03: 0, sr05: 0, g_end: -0.449 } },
      ],
    },
    {
      model_name: "NaviLLM",
      team: "baseline (EZCAM-trained feature adapter)",
      date: "2026-11-13",
      links: {},
      badge: "Reference \u00b7 paper evaluation",
      note: "Evaluated by the EZCAM-Bench team for the paper, restricted to the 54 leaderboard episodes (PF41). All-49-scene numbers = paper Table 1.",
      scores: { overall: 0.2638, seen: 0.3326, unseen: 0.2295, auc: 0.1948, sr03: 0.3333, sr05: 0.1852, g_end: -0.2127, episodes: 54, all49_gain: 0.2077, all49_auc: 0.1755, all49_sr03: 0.279, all49_g_end: -0.4049 },
      per_env: [
        { env: "re9-scene31", split: "seen", score: 0.2602, metrics: { episodes: 6, auc: 0.2414, sr03: 0.5, sr05: 0.1667, g_end: -0.2443 } },
        { env: "b1-xiaoxitian-zhaojinghu", split: "seen", score: 0.5806, metrics: { episodes: 6, auc: 0.3986, sr03: 0.8333, sr05: 0.6667, g_end: -0.1477 } },
        { env: "b1-pansidong", split: "seen", score: 0.1569, metrics: { episodes: 6, auc: 0.1424, sr03: 0.3333, sr05: 0, g_end: -0.9911 } },
        { env: "ply910_park_bench", split: "unseen", score: 0.0623, metrics: { episodes: 6, auc: 0.0623, sr03: 0, sr05: 0, g_end: -0.0783 } },
        { env: "ply910_everest_drive", split: "unseen", score: 0.5165, metrics: { episodes: 6, auc: 0.3047, sr03: 0.6667, sr05: 0.3333, g_end: 0.2172 } },
        { env: "fo-dataset-playroom", split: "unseen", score: 0.1776, metrics: { episodes: 6, auc: 0.1295, sr03: 0.1667, sr05: 0.1667, g_end: 0.1384 } },
        { env: "interior-0042-839881", split: "unseen", score: 0.0827, metrics: { episodes: 6, auc: 0.081, sr03: 0, sr05: 0, g_end: -0.611 } },
        { env: "interior-0007-840137", split: "unseen", score: 0.4952, metrics: { episodes: 6, auc: 0.3502, sr03: 0.5, sr05: 0.3333, g_end: 0.183 } },
        { env: "interior-0032-839877", split: "unseen", score: 0.0426, metrics: { episodes: 6, auc: 0.0426, sr03: 0, sr05: 0, g_end: -0.3804 } },
      ],
    },
    {
      model_name: "NaVid",
      team: "baseline (EZCAM-trained feature adapter)",
      date: "2026-11-13",
      links: {},
      badge: "Reference \u00b7 paper evaluation",
      note: "Evaluated by the EZCAM-Bench team for the paper, restricted to the 54 leaderboard episodes (PF41). All-49-scene numbers = paper Table 1.",
      scores: { overall: 0.2264, seen: 0.3486, unseen: 0.1653, auc: 0.18, sr03: 0.2963, sr05: 0.1111, g_end: -0.2474, episodes: 54, all49_gain: 0.2006, all49_auc: 0.1679, all49_sr03: 0.235, all49_g_end: -0.2561 },
      per_env: [
        { env: "re9-scene31", split: "seen", score: 0.2954, metrics: { episodes: 6, auc: 0.2494, sr03: 0.3333, sr05: 0.3333, g_end: -0.3279 } },
        { env: "b1-xiaoxitian-zhaojinghu", split: "seen", score: 0.4972, metrics: { episodes: 6, auc: 0.3352, sr03: 0.6667, sr05: 0.1667, g_end: -0.006 } },
        { env: "b1-pansidong", split: "seen", score: 0.2531, metrics: { episodes: 6, auc: 0.1976, sr03: 0.3333, sr05: 0.1667, g_end: -0.4912 } },
        { env: "ply910_park_bench", split: "unseen", score: 0.1044, metrics: { episodes: 6, auc: 0.089, sr03: 0.1667, sr05: 0, g_end: -0.2061 } },
        { env: "ply910_everest_drive", split: "unseen", score: 0.4141, metrics: { episodes: 6, auc: 0.3463, sr03: 0.6667, sr05: 0.3333, g_end: 0.0773 } },
        { env: "fo-dataset-playroom", split: "unseen", score: 0.1319, metrics: { episodes: 6, auc: 0.0959, sr03: 0.1667, sr05: 0, g_end: -0.2885 } },
        { env: "interior-0042-839881", split: "unseen", score: 0.0697, metrics: { episodes: 6, auc: 0.0685, sr03: 0, sr05: 0, g_end: -0.3566 } },
        { env: "interior-0007-840137", split: "unseen", score: 0.2025, metrics: { episodes: 6, auc: 0.1719, sr03: 0.3333, sr05: 0, g_end: -0.1829 } },
        { env: "interior-0032-839877", split: "unseen", score: 0.0695, metrics: { episodes: 6, auc: 0.0659, sr03: 0, sr05: 0, g_end: -0.4448 } },
      ],
    },
    /* Example for a future external submission (remove the comment markers and fill in):
    {
      model_name: "Your-Model-Name",
      team: "Your team",
      date: "2026-12-01",
      links: { paper: "https://...", code: "https://...", model: "https://huggingface.co/..." },
      badge: "Verified by organisers",
      note: "Run by the organisers with the official evaluator on the 54 leaderboard episodes.",
      scores: { overall: 0.0, seen: 0.0, unseen: 0.0, auc: 0.0, sr03: 0.0, sr05: 0.0, g_end: 0.0, episodes: 54 },
      per_env: [
        { env: "env-name", split: "seen", score: 0.0, metrics: { episodes: 6, auc: 0.0, sr03: 0.0, sr05: 0.0, g_end: 0.0 } },
      ],
    },
    */
  ],
};