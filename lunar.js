/* Âm lịch Việt Nam, múi giờ +7. Thuật toán của Hồ Ngọc Đức (dựa trên J. Meeus). */
const Lunar = (() => {
  const PI = Math.PI, INT = Math.floor, TZ = 7;
  const jdn = (d, m, y) => {
    const a = INT((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + INT((153 * mm + 2) / 5) + 365 * yy + INT(yy / 4) - INT(yy / 100) + INT(yy / 400) - 32045;
  };
  const newMoon = k => {
    const T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = PI / 180;
    let J = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
    J += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    const P = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
    const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    let C = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
    C += -0.4068 * Math.sin(P * dr) + 0.0161 * Math.sin(dr * 2 * P) - 0.0004 * Math.sin(dr * 3 * P);
    C += 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + P)) - 0.0074 * Math.sin(dr * (M - P));
    C += 0.0004 * Math.sin(dr * (2 * F + M)) - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + P));
    C += 0.0010 * Math.sin(dr * (2 * F - P)) + 0.0005 * Math.sin(dr * (2 * P + M));
    const dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
      : -0.000278 + 0.000265 * T + 0.000262 * T2;
    return J + C - dt;
  };
  const sunLong = jd => { // radian
    const T = (jd - 2451545.0) / 36525, T2 = T * T, dr = PI / 180;
    const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
    const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
    DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
    const L = (L0 + DL) * dr;
    return L - PI * 2 * INT(L / (PI * 2));
  };
  const newMoonDay = k => INT(newMoon(k) + 0.5 + TZ / 24);
  const sunSector = day => INT(sunLong(day - 0.5 - TZ / 24) / PI * 6);
  const month11 = y => {
    const k = INT((jdn(31, 12, y) - 2415021) / 29.530588853);
    let nm = newMoonDay(k);
    if (sunSector(nm) >= 9) nm = newMoonDay(k - 1);
    return nm;
  };
  const leapOffset = a11 => {
    const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
    let last, i = 1, arc = sunSector(newMoonDay(k + i));
    do { last = arc; i++; arc = sunSector(newMoonDay(k + i)); } while (arc !== last && i < 14);
    return i - 1;
  };
  const convert = (d, m, y) => {
    const day = jdn(d, m, y);
    const k = INT((day - 2415021.076998695) / 29.530588853);
    let start = newMoonDay(k + 1);
    if (start > day) start = newMoonDay(k);
    let a11 = month11(y), b11 = a11, ly;
    if (a11 >= start) { ly = y; a11 = month11(y - 1); } else { ly = y + 1; b11 = month11(y + 1); }
    const ld = day - start + 1, diff = INT((start - a11) / 29);
    let leap = false, lm = diff + 11;
    if (b11 - a11 > 365) {
      const off = leapOffset(a11);
      if (diff >= off) { lm = diff + 10; leap = diff === off; }
    }
    if (lm > 12) lm -= 12;
    if (lm >= 11 && diff < 4) ly -= 1;
    return { day: ld, month: lm, year: ly, leap, jd: day };
  };
  const CAN = 'Giáp Ất Bính Đinh Mậu Kỷ Canh Tân Nhâm Quý'.split(' ');
  const CHI = 'Tý Sửu Dần Mão Thìn Tỵ Ngọ Mùi Thân Dậu Tuất Hợi'.split(' ');
  const TERMS = ['Xuân phân','Thanh minh','Cốc vũ','Lập hạ','Tiểu mãn','Mang chủng','Hạ chí','Tiểu thử','Đại thử','Lập thu','Xử thử','Bạch lộ','Thu phân','Hàn lộ','Sương giáng','Lập đông','Tiểu tuyết','Đại tuyết','Đông chí','Tiểu hàn','Đại hàn','Lập xuân','Vũ thủy','Kinh trập'];
  const HD = ['110100101100','001101001011','110011010010','101100110100','001011001101','010010110011'];
  return {
    convert,
    yearName: y => CAN[(y + 6) % 10] + ' ' + CHI[(y + 8) % 12],
    monthName: (m, y) => CAN[(y * 12 + m + 3) % 10] + ' ' + CHI[(m + 1) % 12],
    dayName: jd => CAN[(jd + 9) % 10] + ' ' + CHI[(jd + 1) % 12],
    term: jd => TERMS[INT(sunLong(jd + 0.5 - TZ / 24) / PI * 12)],
    termStarts: jd => INT(sunLong(jd + 0.5 - TZ / 24) / PI * 12) !== INT(sunLong(jd - 0.5 - TZ / 24) / PI * 12),
    goodHours: jd => [...HD[((jd + 1) % 12) % 6]].map((c, i) => c === '1' ? `${CHI[i]} (${(i * 2 + 23) % 24}–${(i * 2 + 1) % 24}h)` : null).filter(Boolean)
  };
})();
if (typeof module !== 'undefined') module.exports = Lunar;
