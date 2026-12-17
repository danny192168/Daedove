/**
 * The Daedove mark — one drawing, three consumers.
 *
 * Consumed by:
 *   - scripts/generate-brand.mjs  (app icon, adaptive layers, splash, favicon)
 *   - src/ui/DoveMark.tsx         (react-native-svg, in-app)
 *   - web/src/components/dove.tsx (inline SVG, site)
 *
 * A dove in a speech bubble, sealed in five flat inks: a vermilion bubble and
 * body, a bone ring and bird, a white wing facet, an amber beak and a charcoal
 * eye. The artwork is transparent outside and centred in a 2048 square, so the
 * same geometry sits on bone or charcoal without swapping colours.
 *
 * Copied from `brand/dove.mjs` so the web build is self-contained under
 * `web/` (Vercel Root Directory). Keep the two in sync.
 */

export const VIEWBOX = 2048;

/** The five mark inks exactly as supplied, plus the paper canvas for opaque icon tiles. */
export const COLORS = {
  canvas: '#F4F0E6',
  vermilion: '#CA3827',
  bone: '#F1EFE5',
  white: '#FEFEFE',
  amber: '#F5AF37',
  charcoal: '#1D1D1C',
};

/** Filled paths in painter's order. Every layer is opaque. */
export const LAYERS = [
  {
    fill: COLORS.vermilion,
    d: 'M 988.715 407.43 C 1011.94 404.867 1064.61 407.329 1088.43 409.816 C 1251.28 427.16 1400.59 508.426 1503.58 635.768 C 1607.17 763.224 1655.52 926.8 1637.86 1090.09 C 1620.23 1252.48 1538.94 1401.25 1411.8 1503.8 C 1284.43 1607.32 1120.93 1655.57 957.762 1637.78 C 951.347 1637.72 931.79 1634.5 925.025 1633.47 C 860.191 1623.61 806.137 1603.67 747.286 1576.2 C 716.045 1589.16 684.874 1602.29 653.776 1615.59 C 634.917 1623.62 609.657 1635.98 590.356 1640.19 C 545.407 1649.99 499.542 1609.91 503.685 1563.91 C 505.244 1546.59 512.027 1527.84 516.892 1510.91 C 526.233 1478.36 535.774 1445.87 545.515 1413.44 C 464.093 1313.9 415.93 1191.34 407.804 1063 C 397.588 900.889 451.755 741.296 558.536 618.896 C 667.617 493.374 822.703 417.138 988.715 407.43 z',
  },
  {
    fill: COLORS.bone,
    d: 'M 998.188 456.427 C 1029.89 453.625 1081.43 457.897 1112.69 462.753 C 1260.05 486.301 1392.24 566.849 1480.73 687.01 C 1571.16 809.058 1608.77 962.319 1585.11 1112.36 C 1561.29 1261.4 1479.3 1394.88 1357.15 1483.52 C 1237 1571.21 1087.09 1607.95 940.006 1585.76 C 929.588 1584.93 908.482 1580.35 898.16 1577.96 C 862.617 1569.75 827.922 1558.22 794.531 1543.53 C 779.534 1536.85 764.81 1528.99 749.976 1521.81 C 735.185 1527.1 715.99 1535.82 701.211 1542.15 L 632.764 1571.21 C 618.82 1577.21 584.461 1594.93 570.42 1591.22 C 564.255 1589.62 559.012 1585.57 555.911 1580.01 C 553.517 1575.7 552.116 1569.12 553.069 1564.38 C 556.626 1546.65 562.934 1527.36 568.041 1509.95 L 599.621 1402.53 C 583.506 1381.94 570.42 1366.65 555.368 1344.49 C 497.413 1260.23 463.421 1161.81 457.02 1059.74 C 447.415 909.091 498.367 760.84 598.558 647.924 C 703.637 529.615 841.065 465.744 998.188 456.427 z',
  },
  {
    fill: COLORS.vermilion,
    d: 'M 1008.64 481.435 C 1037.89 480.138 1076.6 483.218 1105.4 487.482 C 1248.03 509.373 1376.09 587.101 1461.33 703.522 C 1546.29 819.038 1581.94 963.548 1560.45 1105.32 C 1538.81 1246.49 1462.4 1373.44 1347.79 1458.65 C 1253.58 1529.06 1139.02 1566.95 1021.4 1566.58 C 989.403 1566.32 964.069 1563.42 932.732 1558.67 C 884.556 1550.33 837.684 1535.7 793.322 1515.15 C 779.85 1508.93 766.596 1500.4 753.103 1494.55 L 751.792 1493.99 L 751.106 1494.13 C 740.959 1496.07 709.759 1510.77 697.808 1515.83 L 578.696 1566.22 C 593.146 1510.01 613.711 1451.81 627.42 1396.65 C 622.894 1388.77 610.886 1375.58 604.701 1367.98 C 594.051 1355 584.025 1341.51 574.657 1327.58 C 518.586 1245.26 486.46 1148.99 481.857 1049.5 C 475.174 906.685 525.218 767.019 621.079 660.948 C 724.444 546.734 856.074 488.975 1008.64 481.435 z',
  },
  {
    fill: COLORS.bone,
    d: 'M 1039.7 888.739 C 1047.29 882.736 1064.87 874.62 1074.05 870.08 C 1091.3 861.627 1108.51 853.073 1125.66 844.417 L 1266.87 773.414 C 1297.86 757.815 1331.11 740.391 1362.39 725.847 L 1289.06 924.52 L 1263.52 993.278 C 1259.83 1003.27 1251.75 1030.39 1244.91 1035.82 L 1243.43 1037.01 C 1234.62 1044.02 1219.54 1053.43 1209.71 1060.03 L 1154.99 1097.25 C 1142.01 1106.02 1127.03 1115.58 1114.83 1125.12 L 1168.36 1166.46 C 1173.67 1170.59 1194.71 1187.52 1199.83 1189.98 C 1212.27 1195.97 1235.11 1201.31 1249.3 1205.76 C 1301.63 1221.87 1354.06 1237.65 1406.59 1253.11 C 1401.46 1258.07 1395.7 1263.09 1390.3 1267.8 C 1352.47 1300.84 1315.31 1335.2 1276.87 1367.49 C 1235.73 1336.2 1194.76 1304.69 1153.95 1272.97 C 1086.83 1283.19 1017.03 1296.88 950.15 1305.64 L 777.756 1200.84 C 771.608 1179.01 734.521 1031.56 728.604 1023.12 C 720.195 1011.11 696.498 994.215 684.725 983.192 C 659.974 982.879 634.57 983.226 609.766 983.312 C 626.914 966.998 645.376 951.586 662.298 935.075 L 692.099 879.245 C 719.58 873.414 750.732 870.246 779.157 864.741 C 789.98 873.646 806.597 890.906 817.112 901.095 C 832.815 916.205 848.428 931.409 863.949 946.706 C 867.881 950.582 872.134 954.524 875.928 958.507 C 894.701 978.211 916.079 993.63 938.318 1009.3 C 947.395 1000.11 964.162 978.904 973.241 968.147 C 995.562 941.818 1017.72 915.348 1039.7 888.739 z',
  },
  {
    fill: COLORS.white,
    d: 'M 1039.7 888.739 C 1047.29 882.736 1064.87 874.62 1074.05 870.08 C 1091.3 861.627 1108.51 853.073 1125.66 844.417 L 1266.87 773.414 C 1297.86 757.815 1331.11 740.391 1362.39 725.847 L 1289.06 924.52 L 1263.52 993.278 C 1259.83 1003.27 1251.75 1030.39 1244.91 1035.82 L 1243.43 1037.01 C 1234.62 1044.02 1219.54 1053.43 1209.71 1060.03 L 1154.99 1097.25 C 1142.01 1106.02 1127.03 1115.58 1114.83 1125.12 C 1110.45 1127.13 1090.16 1141.66 1085.94 1145.09 C 1084.14 1129.61 1080.67 1111.97 1077.97 1096.4 L 1063.19 1011.9 L 1050.37 937.839 C 1048.7 928.16 1044.08 895.365 1039.7 888.739 z',
  },
  {
    fill: COLORS.amber,
    d: 'M 662.298 935.075 C 667.391 948.774 678.141 969.744 684.725 983.192 C 659.974 982.879 634.57 983.226 609.766 983.312 C 626.914 966.998 645.376 951.586 662.298 935.075 z',
  },
  {
    fill: COLORS.charcoal,
    d: 'M 725.288 916.509 C 730.474 914.779 736.19 915.971 740.252 919.63 C 744.314 923.289 746.095 928.85 744.914 934.188 C 743.733 939.526 739.772 943.817 734.546 945.421 C 726.6 947.859 718.17 943.454 715.635 935.538 C 713.1 927.622 717.403 919.139 725.288 916.509 z',
  },
  {
    fill: COLORS.bone,
    d: 'M 1100.48 646.813 C 1103.62 651.016 1116.11 803.977 1118.28 825.166 L 1059.63 854.324 C 1055.17 856.564 1032.57 867.623 1029.55 870.409 C 1018.97 880.18 1005.27 897.778 995.592 909.421 L 934.996 981.809 L 924.475 973.79 C 915.424 967.214 905.457 959.071 896.545 952.106 C 902.773 927.337 908.338 902.367 914.056 877.465 C 916.776 865.627 918.613 851.098 923.45 840.014 C 928.294 828.912 993.304 762.278 1006.05 748.526 C 1037.41 714.683 1068.02 679.591 1100.48 646.813 z',
  },
];

/** The outer speech-bubble silhouette, used for single-ink icon masks. */
export const BUBBLE_PATH = LAYERS[0].d;

/** Ink bounding box in viewBox units, used for optical centring. */
export const BBOX = { x0: 406.58, y0: 406.35, x1: 1641.43, y1: 1641.68 };

/**
 * How much of its square the mark's ink occupies.
 *
 * A tile icon wants a confident fill; an adaptive-mask foreground has to stay
 * inside Android's 66/108 safe zone. Small inline marks fill more of their box
 * than the splash so the dove stays legible at 24–40px.
 */
export const FILL = {
  glyph: 0.82,
  tile: 0.72,
  compact: 0.8,
  adaptive: 0.6,
  monochrome: 0.58,
  notification: 0.72,
  splash: 0.5,
};

const ART = Math.max(BBOX.x1 - BBOX.x0, BBOX.y1 - BBOX.y0);
const CX = (BBOX.x0 + BBOX.x1) / 2;
const CY = (BBOX.y0 + BBOX.y1) / 2;

function round(n, places = 2) {
  const f = 10 ** places;
  return Math.round(n * f) / f;
}

function frameFor(fill) {
  const side = ART / fill;
  return { x: round(CX - side / 2), y: round(CY - side / 2), side: round(side) };
}

/** Square viewBox that frames the mark's ink at `fill` of the box. */
export function framedViewBox(fill = FILL.glyph) {
  const { x, y, side } = frameFor(fill);
  return `${x} ${y} ${side} ${side}`;
}

/**
 * Full SVG document with every ink layer. Pass `fill: null` for the untouched
 * 2048 master; pass a `background` for opaque tiles and PWA icons.
 */
export function logoSvg({ size = VIEWBOX, fill = null, background = null } = {}) {
  const full = fill == null;
  const frame = full ? { x: 0, y: 0, side: VIEWBOX } : frameFor(fill);
  const viewBox = full ? `0 0 ${VIEWBOX} ${VIEWBOX}` : `${frame.x} ${frame.y} ${frame.side} ${frame.side}`;
  const bg = background
    ? `<rect x="${frame.x}" y="${frame.y}" width="${frame.side}" height="${frame.side}" fill="${background}"/>`
    : '';
  const paths = LAYERS.map((layer) => `<path fill="${layer.fill}" d="${layer.d}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${viewBox}">${bg}${paths}</svg>`;
}

/**
 * Single-ink speech-bubble silhouette for Android themed icons and the status
 * bar notification icon, where the system tints the glyph itself.
 */
export function silhouetteSvg({
  size = VIEWBOX,
  fill = FILL.monochrome,
  color = '#FFFFFF',
  background = null,
} = {}) {
  const frame = frameFor(fill);
  const bg = background
    ? `<rect x="${frame.x}" y="${frame.y}" width="${frame.side}" height="${frame.side}" fill="${background}"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${frame.x} ${frame.y} ${frame.side} ${frame.side}">${bg}<path fill="${color}" d="${BUBBLE_PATH}"/></svg>`;
}
