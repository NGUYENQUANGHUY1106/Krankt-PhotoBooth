// Original procedural line art. Coordinates use a 100-unit square with a die-cut margin.
export type Part = { d: string; fill?: string; line?: string; weight?: number };
const pink = '#FF95B3',
  red = '#EF4561',
  cream = '#FFF0D2',
  blue = '#94D4FF',
  mint = '#91DFBA',
  gold = '#FFD566',
  violet = '#C4A8FC',
  white = '#FFFFFF',
  brown = '#AE7858',
  dark = '#443344';
const p = (d: string, fill = pink, line = dark, weight = 3): Part => ({ d, fill, line, weight });
const l = (d: string, line = dark, weight = 3): Part => ({ d, line, weight });
const o = (x: number, y: number, r: number, fill = white, h = r, line = dark) =>
  p(`M${x - r} ${y}a${r} ${h} 0 1 0 ${2 * r} 0a${r} ${h} 0 1 0 ${-2 * r} 0Z`, fill, line);
const dot = (x: number, y: number, r = 3, c = dark) => o(x, y, r, c, r, c);
const box = (x: number, y: number, w: number, h: number, c = white, r = Math.min(5, w / 2, h / 2)) =>
  p(
    `M${x + r} ${y}h${w - r * 2}q${r} 0 ${r} ${r}v${h - r * 2}q0 ${r} -${r} ${r}h-${w - 2 * r}q-${r} 0 -${r} -${r}v-${h - r * 2}q0 -${r} ${r} -${r}Z`,
    c,
  );
const heart = (x = 50, y = 50, r = 32, c = red) =>
  p(
    `M${x} ${y + r}c-${2.2 * r} -${1.5 * r} -${0.6 * r} -${2.5 * r} 0 -${1.65 * r}c${0.6 * r} -${0.85 * r} ${2.2 * r} ${0.15 * r} 0 ${1.65 * r}Z`,
    c,
  );
const burst = (x = 50, y = 50, r = 38, c = gold, n = 5, f = 0.52) =>
  p(
    'M' +
      Array.from({ length: 2 * n }, (_, i) => {
        const a = (i * Math.PI) / n,
          k = r * (i % 2 ? f : 1);
        return [x + k * Math.sin(a), y - k * Math.cos(a)].join(' ');
      }).join('L') +
      'Z',
    c,
  );
const face = (x = 50, y = 55) => [
  dot(x - 10, y),
  dot(x + 10, y),
  l(`M${x - 4} ${y + 6}q4 6 8 0`),
  dot(x - 17, y + 5, 2, pink),
  dot(x + 17, y + 5, 2, pink),
];
const petals = (x = 50, y = 50, r = 23, c = pink, n = 6) => [
  ...Array.from({ length: n }, (_, i) =>
    o(x + r * Math.sin((2 * i * Math.PI) / n), y + r * Math.cos((2 * i * Math.PI) / n), r * 0.65, c),
  ),
  o(x, y, r * 0.66, gold),
];
const bow = [p('M50 50Q4 7 12 50Q4 93 50 50Q96 93 88 50Q96 7 50 50Z'), o(50, 50, 9, red)];
const leaf = p('M22 78Q8 15 84 14Q85 92 22 78Z', mint);
const steam = l('M32 34q-8 -8 0 -16M50 34q-8 -8 0 -20M68 34q-8 -8 0 -16');
const groups: Record<string, Record<string, Part[]>> = {
  'Tình yêu': {
    'Trái tim đôi': [heart(36, 42, 26, pink), heart(65, 60, 23)],
    'Thư tình': [box(10, 26, 80, 51, cream), l('M12 29L50 59L88 29M12 75L38 49M88 75L62 49'), heart(50, 51, 12)],
    'Nhẫn đính hôn': [
      o(50, 58, 29, gold),
      o(50, 58, 21, white),
      p('M30 22L40 12H60L70 22L50 43Z', blue),
      l('M31 22H69L50 13L42 22L50 42'),
    ],
    'Khóa tim': [
      l('M30 52V31C30 5 70 5 70 31V52', dark, 9),
      box(19, 39, 62, 46, pink),
      heart(50, 58, 11, white),
      l('M50 66V74'),
    ],
    'Nơ tình yêu': [p('M42 46L18 86L34 80L39 89L49 50L64 89L69 77L86 85L55 42Z', red), ...bow],
    'Dấu son': [
      p('M9 50Q37 14 50 33Q61 13 91 50Q51 97 9 50Z', red),
      p('M14 50Q36 43 50 50Q67 42 86 50Q53 67 14 50Z', white),
    ],
    'Tim có cánh': [p('M43 67Q13 66 9 24L46 42L91 24Q87 69 48 67Z', white), heart(50, 51, 25)],
    'Tín hiệu yêu': [l('M18 31Q50 3 82 31M29 42Q50 24 71 42', red, 7), heart(50, 62, 19, pink)],
    Cupid: [heart(), l('M12 85L86 15M70 15H86V31M12 68V85H30', gold, 6)],
    'Chìa khóa': [
      l('M42 58L78 22M65 35L81 51M75 25L87 37', dark, 11),
      heart(33, 63, 23, gold),
      heart(33, 62, 9, cream),
    ],
    'Gấu ôm tim': [
      o(27, 28, 13, brown),
      o(73, 28, 13, brown),
      o(50, 43, 30, cream),
      ...face(50, 36),
      heart(50, 66, 22),
      o(24, 63, 8, cream),
      o(76, 63, 8, cream),
    ],
    'Lời thương': [
      p('M20 16H80Q90 16 90 29V63Q90 73 75 73H47L27 89L31 73H20Q10 73 10 62V29Q10 16 20 16Z', pink),
      heart(50, 43, 19, white),
    ],
    'Hẹn hò': [box(16, 19, 68, 66), box(16, 35, 68, 50, white), l('M30 12V26M70 12V26', dark, 6), heart(50, 57, 16)],
    'Nhịp tim': [heart(50, 46, 36, pink), l('M11 51H34L44 32L54 66L62 51H89', white, 5)],
    'Tim băng dán': [
      heart(50, 47, 36),
      box(23, 40, 54, 19, cream, 9),
      l('M43 41V58M57 41V58'),
      dot(32, 49, 1),
      dot(68, 49, 1),
    ],
  },
  'Bạn bè': {
    'Đôi bạn': [o(33, 44, 23, gold), o(66, 54, 23, mint), ...face(33, 40), ...face(66, 52)],
    'Móc ngoéo': [l('M12 63L29 46Q40 26 53 49T84 37M12 73L29 56Q40 36 53 59T88 47', brown, 7), heart(54, 24, 10)],
    'Vòng tay': [
      ...Array.from({ length: 10 }, (_, i) =>
        o(50 + 30 * Math.cos(i * 0.628), 46 + 29 * Math.sin(i * 0.628), 9, [pink, blue, gold][i % 3]),
      ),
      heart(50, 76, 11),
    ],
    'Huy hiệu nhóm': [
      p('M32 50L19 88L37 80L46 89L53 63L70 89L72 76L88 77L62 47Z', blue),
      burst(49, 41, 32, gold, 10, 0.83),
      burst(49, 40, 19, white),
    ],
    'Mảnh ghép': [
      p('M16 24H38C29 3 68 3 59 24H77V42C99 34 99 72 77 62V82H57C68 58 29 58 39 82H16V63C38 72 38 33 16 42Z', violet),
    ],
    'Đập tay': [
      p('M12 70Q30 56 31 28Q41 15 43 51L51 44L42 75L27 87Z', gold),
      p('M88 70Q70 56 69 28Q59 15 57 51L49 44L58 75L73 87Z', pink),
      l('M50 12V25M32 13L38 19M68 13L62 19'),
    ],
    'Cùng nghe nhạc': [
      l('M18 57C12 1 88 1 82 57', dark, 9),
      box(10, 44, 23, 35, blue),
      box(67, 44, 23, 35, red),
      heart(50, 56, 12),
    ],
    'Cười cùng nhau': [
      o(50, 50, 38, gold),
      l('M23 43L36 38L23 33M77 43L64 38L77 33'),
      p('M27 54H73Q50 98 27 54Z', red),
    ],
    'Tin nhắn đôi': [box(10, 16, 55, 40, blue), box(34, 42, 55, 40, cream), dot(49, 62), dot(62, 62), dot(75, 62)],
    'Liên kết': [
      l('M37 51C1 52 11 7 44 18L60 34Q68 44 57 52M63 49C99 48 89 93 56 82L40 66Q32 56 43 48M35 35L65 65', violet, 10),
    ],
    'Chung ô': [
      l('M50 11V78Q38 95 30 75', dark, 5),
      p('M9 51Q50 -17 91 51Q76 40 64 52Q50 39 35 52Q21 40 9 51Z', pink),
      l('M35 52Q35 25 50 20Q65 25 64 52'),
    ],
    'Hai mảnh tim': [heart(50, 49, 38, violet), l('M48 28L58 43L42 56L54 75', white, 5)],
    'Vé đôi': [box(10, 15, 50, 60, blue), box(37, 25, 50, 60, gold), l('M40 67H84M14 57H35'), burst(62, 46, 16, white)],
    'Chụp chung': [
      box(10, 12, 80, 76, white),
      box(17, 19, 66, 49, mint),
      o(35, 43, 15, gold),
      o(64, 49, 15, pink),
      l('M38 77H62'),
    ],
    'Cặp anh đào': [
      l('M27 61Q50 50 50 15Q64 33 73 60', dark, 5),
      o(28, 66, 18, red),
      o(72, 66, 18, pink),
      p('M50 15Q81 9 81 31Q62 35 50 15Z', mint),
    ],
  },
  'Động vật': {
    'Mèo tam thể': [
      p('M17 53L16 14L41 32H59L84 14L83 53Q94 87 50 87Q6 87 17 53Z', cream),
      p('M19 19L40 34L19 43Z', gold),
      ...face(),
      l('M25 60H9M75 60H91'),
    ],
    'Cún tai cụp': [
      o(50, 51, 32, cream),
      o(20, 43, 11, brown, 24),
      o(80, 43, 11, brown, 24),
      ...face(),
      o(50, 67, 6, pink, 8),
    ],
    'Thỏ trắng': [o(34, 34, 11, white, 25), o(66, 34, 11, white, 25), o(50, 62, 32, white, 24), ...face(50, 60)],
    'Gấu nâu': [
      o(24, 28, 13, brown),
      o(76, 28, 13, brown),
      o(50, 53, 35, brown, 30),
      o(50, 65, 15, cream, 11),
      ...face(),
    ],
    'Vịt vàng': [o(50, 50, 36, gold), o(50, 60, 18, '#FF9544', 9), dot(33, 42), dot(67, 42), l('M42 18Q33 5 57 15')],
    Hamster: [
      o(27, 26, 12, pink),
      o(73, 26, 12, pink),
      o(50, 53, 35, cream),
      o(26, 60, 14, white),
      o(74, 60, 14, white),
      ...face(50, 43),
      box(45, 55, 10, 10),
    ],
    'Mèo ngủ': [
      o(52, 56, 36, gold, 27),
      p('M12 54L17 26L34 39L52 29L58 60Q34 88 12 54Z', cream),
      l('M21 52q4 5 8 0M38 52q4 5 8 0M73 57Q80 76 44 76'),
    ],
    'Cá voi': [
      p('M10 50Q27 13 60 43Q77 65 86 33Q97 58 72 69Q18 95 10 50Z', blue),
      dot(28, 50),
      l('M39 27Q36 11 24 16M41 27Q47 8 55 17', blue, 5),
    ],
    'Ếch cốm': [
      o(50, 58, 38, mint, 25),
      o(30, 35, 15, mint),
      o(70, 35, 15, mint),
      dot(30, 35, 5),
      dot(70, 35, 5),
      l('M29 56Q50 75 71 56'),
    ],
    Cáo: [
      p('M12 14L40 31H60L88 14L79 63L50 87L21 63Z', '#FC9251'),
      p('M19 56Q49 52 50 78Q52 52 81 56L50 87Z', white),
      dot(50, 76, 5),
      dot(34, 48),
      dot(66, 48),
    ],
    'Cá nhỏ': [p('M12 50Q30 9 69 41L89 23V77L69 59Q30 91 12 50Z', pink), dot(28, 45), l('M42 29Q28 50 42 71')],
    'Gấu trúc': [
      o(23, 28, 13, dark),
      o(77, 28, 13, dark),
      o(50, 53, 36, white, 31),
      o(34, 52, 10, dark, 12),
      o(66, 52, 10, dark, 12),
      dot(34, 50, 2, white),
      dot(66, 50, 2, white),
      dot(50, 66),
    ],
    'Ong mật': [
      o(30, 30, 15, blue),
      o(62, 30, 15, blue),
      o(50, 57, 36, gold, 23),
      l('M44 36V78M62 38V76', dark, 8),
      dot(27, 52),
    ],
    'Sứa hồng': [
      l('M25 55q-12 13 0 26M45 55q-12 16 0 32M65 55q-12 13 0 26M80 55q-12 10 0 20', violet, 6),
      p('M13 56C13 0 87 0 87 56Q70 70 50 56Q30 70 13 56Z'),
      ...face(50, 39),
    ],
    'Chim cánh cụt': [
      o(50, 50, 32, dark, 40),
      o(50, 57, 24, white, 29),
      dot(40, 43),
      dot(60, 43),
      p('M42 51H58L50 59Z', gold),
      o(33, 84, 10, gold, 4),
      o(67, 84, 10, gold, 4),
    ],
  },
  'Phụ kiện': {
    'Tai thỏ': [
      p('M22 85C-11 8 35 -18 41 81Z M59 81C65 -18 111 8 78 85Z', white),
      l('M29 70Q14 20 23 31M71 70Q86 20 77 31', pink, 7),
    ],
    'Tai mèo': [p('M12 71L17 21L45 58Z M55 58L83 21L88 71Z', dark), p('M20 59L23 36L35 54Z M65 54L77 36L80 59Z')],
    'Kính trái tim': [
      l('M34 50Q50 39 66 50'),
      heart(28, 48, 20),
      heart(72, 48, 20),
      l('M16 45L22 39M61 45L67 39', white),
    ],
    'Vương miện': [p('M19 74L10 31L34 48L50 15L66 48L90 31L81 74Z', gold), l('M20 65H80'), o(50, 50, 7, red)],
    'Nơ tóc': bow,
    'Ria mép': [p('M50 44C23 17 34 64 9 48Q17 83 50 60Q83 83 91 48C66 64 77 17 50 44Z', dark)],
    'Kính đen': [p('M10 35H90Q87 77 63 60L52 43H48L37 60Q13 77 10 35Z', dark), l('M20 51L29 42M68 51L77 42', white, 5)],
    'Kính tròn': [o(29, 48, 18, blue), o(71, 48, 18, blue), l('M47 47H53M20 47L27 39M62 47L69 39')],
    'Mũ nồi': [p('M20 63Q-6 32 42 29L45 15L53 16L52 29Q101 26 84 59L76 72Z', red), l('M20 57L80 65')],
    'Mũ cao bồi': [
      p('M13 55L26 60L31 27Q50 37 69 27L74 60L87 55Q92 87 50 73Q8 87 13 55Z', brown),
      l('M27 53H73', gold, 7),
    ],
    'Sừng quỷ': [p('M33 69Q5 63 13 22Q16 43 43 47Z M67 69Q95 63 87 22Q84 43 57 47Z', red)],
    'Hào quang': [o(50, 50, 39, gold, 16), o(50, 50, 31, white, 8), burst(24, 34, 12, white, 4)],
    'Má hồng': [
      o(23, 52, 13, pink, 7, pink),
      o(77, 52, 13, pink, 7, pink),
      l('M19 55L22 48M25 55L28 48M73 55L76 48M79 55L82 48', red),
    ],
    'Cà vạt': [p('M35 12H65L58 32L69 74L50 89L31 74L42 32Z', blue), l('M42 32H58M39 48L60 39M36 66L64 55')],
    'Mặt nạ': [
      p('M9 34L50 45L91 34Q80 90 50 61Q20 90 9 34Z', violet),
      o(32, 52, 10, white, 5),
      o(68, 52, 10, white, 5),
    ],
  },
  'Dễ thương': {
    'Mây cười': [p('M23 72C0 72 6 40 27 42C25 8 73 8 73 42C94 40 100 72 77 72Z', white), ...face()],
    'Kẹo ngọt': [p('M12 29L50 51L88 29V71L50 51L12 71Z', blue), o(50, 50, 23), l('M32 40L54 69M45 29L67 58')],
    'Sữa hộp': [p('M25 35L37 14H65L76 35V85H25Z', white), l('M25 35H76L61 14M37 21H66'), ...face()],
    'Gấu bông': [
      o(50, 65, 23, brown),
      o(20, 69, 11, cream),
      o(80, 69, 11, cream),
      o(32, 21, 9, brown),
      o(68, 21, 9, brown),
      o(50, 37, 23, cream),
      ...face(50, 32),
    ],
    'Bánh kem cười': [box(15, 37, 70, 42, cream), o(50, 30, 10, red), box(15, 37, 70, 12), ...face(50, 60)],
    'Quả đào': [p('M50 29C-9 3 5 72 50 87C95 72 109 3 50 29Z'), p('M50 29Q41 6 21 13Z', mint), ...face()],
    'Sao vui': [burst(50, 50, 41, gold, 5, 0.67), ...face(50, 49)],
    'Nấm nhỏ': [
      box(33, 42, 34, 43, cream),
      p('M12 52C12 0 88 0 88 52Z', red),
      dot(39, 30, 5, white),
      dot(60, 40, 5, white),
      dot(43, 64),
      dot(57, 64),
    ],
    'Bánh bao': [
      p('M11 58Q13 39 43 20L50 25L58 20Q91 38 89 58Q84 87 50 81Q13 87 11 58Z', white),
      ...face(),
      l('M41 25L34 37M57 26L64 37'),
    ],
    'Bánh flan': [p('M16 75L28 29H72L84 75Z', gold), o(50, 28, 22, brown, 7), ...face()],
    'Chú ma': [p('M18 86V44C18 1 82 1 82 44V86L68 74L51 86L33 74Z', white), ...face(50, 44)],
    'Kem que': [box(43, 58, 14, 30, cream), box(24, 13, 52, 55, mint, 15), ...face(50, 38)],
    'Cherry cute': [o(50, 59, 29, red), l('M50 33Q46 15 65 9'), ...face(50, 56)],
    'Giọt nước': [p('M50 10Q-7 83 50 87Q107 83 50 10Z', blue), ...face(50, 59)],
    'Củ cà rốt': [
      p('M44 35L32 12L47 19L57 9L60 31Z', mint),
      p('M25 39Q51 23 75 39L49 89Z', '#FF934A'),
      dot(42, 49),
      dot(56, 49),
    ],
  },
  'Hàn Quốc': {
    'Nơ mảnh': [l('M50 46C-22 0 15 79 50 46C122 0 85 79 50 46L34 88M50 46L75 81', red, 5)],
    'Tem ảnh': [
      box(18, 10, 64, 80),
      box(27, 18, 46, 26, white),
      box(27, 50, 46, 26, white),
      heart(50, 31, 9),
      burst(50, 63, 10),
    ],
    'Hoa mini': [...petals(30, 33, 12), ...petals(64, 64, 15, white), burst(70, 24, 9, gold, 4)],
    'Quạt giấy': [p('M50 81L9 35Q50 -6 91 35Z', pink), l('M50 81L27 23M50 81V16M50 81L73 23')],
    'Áo Hanbok': [
      p('M28 43L10 51L12 29L36 13H64L88 29L90 51L72 43Z', mint),
      p('M29 42H71L85 86H15Z'),
      l('M36 13L60 42M64 13L50 28M51 43L56 66'),
    ],
    'Tim ngón tay': [p('M35 86L18 49L39 44L31 31L41 24L52 38L65 27L73 35L61 48L75 57L63 86Z', cream), heart(51, 17, 9)],
    'Bánh cá': [
      p('M10 48Q30 7 71 39L89 30V70L71 61Q30 91 10 48Z', gold),
      dot(25, 43),
      l('M37 31V68M38 37L67 60M38 61L64 38'),
    ],
    'Ruy băng lụa': [p('M9 37H28V26H73V37H91L82 56L91 73H65V61H34V73H9L18 56Z'), l('M28 37V61H73V37')],
    'Tách matcha': [p('M13 46H87Q82 80 50 80Q18 80 13 46Z', cream), o(50, 46, 37, mint, 9), steam],
    'Máy ảnh mini': [box(13, 27, 74, 53), o(50, 53, 19, white), o(50, 53, 12, blue), box(20, 21, 17, 7), dot(77, 37)],
    'Thẻ idol': [box(22, 11, 56, 78, violet), o(50, 39, 18, cream), p('M30 69Q50 37 70 69Z', blue), heart(68, 68, 11)],
    'Trâm cài': [l('M15 79L76 19M31 86L85 32', brown, 5), ...petals(64, 35, 16)],
    'Vương trượng': [l('M19 83L62 38', violet, 8), burst(62, 36, 27), burst(21, 27, 10, pink, 4)],
    'Dấu ngày': [o(50, 50, 38, cream), o(50, 50, 30, pink), box(12, 39, 76, 22), l('M23 50H37M44 50H54M61 50H77')],
    'Nhãn nụ cười': [p('M13 22L36 29L52 18L68 29L89 22L84 78L64 72L48 85L32 72L12 78Z', gold), ...face(50, 46)],
  },
  Y2K: {
    'Sao chrome': [burst(50, 50, 41, blue, 4, 0.29), burst(50, 50, 25, white, 4, 0.25)],
    'Bướm tím': [
      p('M50 49C-13 -42 11 69 30 55C1 83 46 95 50 58C54 95 99 83 70 55C89 69 113 -42 50 49Z', violet),
      l('M50 68V37L41 28M50 37L59 28'),
    ],
    'Máy ảnh số': [box(10, 24, 80, 53, blue), box(16, 32, 43, 36, dark), dot(74, 53, 8, white), l('M68 35H81')],
    'Máy nghe nhạc': [box(23, 10, 54, 80, white), box(29, 18, 42, 26, blue), o(50, 66, 15, pink), o(50, 66, 5)],
    'Đĩa CD': [o(50, 50, 39, violet), p('M48 50L26 20L47 12L52 50L76 78L54 88Z', blue), o(50, 50, 10)],
    'Điện thoại gập': [
      box(28, 9, 44, 41, pink),
      box(33, 14, 34, 29, blue),
      box(28, 50, 44, 41, violet),
      l('M38 61H62M38 71H62M38 81H62'),
    ],
    'Con trỏ': [p('M22 11L83 55L57 58L70 82L56 89L43 63L22 82Z', white)],
    'Tim pixel': [
      p('M10 31H20V19H40V29H60V19H80V31H90V54H80V64H70V74H60V84H40V74H30V64H20V54H10Z', red),
      l('M23 42V32H31', white, 5),
    ],
    'Giao diện cũ': [
      box(10, 16, 80, 68, blue),
      box(10, 16, 80, 17, violet),
      l('M75 21L82 28M82 21L75 28'),
      heart(50, 56, 16),
    ],
    'Máy chơi game': [
      box(11, 29, 78, 43, violet, 16),
      l('M22 49H41M32 39V59', white, 6),
      dot(63, 55, 5, red),
      dot(76, 45, 5, gold),
    ],
    'Đĩa mềm': [
      p('M15 14H71L86 29V86H15Z', violet),
      box(31, 14, 32, 24),
      box(27, 52, 46, 34, blue),
      l('M35 62H65M35 73H56'),
    ],
    'Âm nhạc': [l('M32 74V31L77 18V64M33 42L76 29', dark, 6), o(22, 74, 12, pink, 9), o(67, 64, 12, pink, 9)],
    'Tia điện': [p('M54 10L17 59H45L34 90L85 36H58L70 10Z', violet), l('M39 48L52 31', white)],
    'Đầu lâu vui': [
      p('M29 68C-33 -3 133 -3 71 68V86H29Z', white),
      o(35, 47, 10, dark),
      heart(66, 46, 10),
      l('M44 72V86M56 72V86'),
    ],
    'Ngọn lửa': [
      p('M50 90Q3 81 23 32L35 48L54 8L63 41L76 27Q98 83 50 90Z', pink),
      p('M50 88Q24 84 49 51Q75 79 50 88Z', gold),
    ],
  },
  'Vẽ tay': Object.fromEntries(
    Object.entries({
      'Mũi tên cong': 'M11 74Q25 16 83 35M64 16L86 35L60 47',
      'Gạch chân': 'M11 48L87 37L26 62L89 57',
      'Khoanh tròn': 'M79 34C39 2 -34 81 47 75C121 70 90 10 36 35',
      'Tia sáng': 'M15 50H30M72 50H88M50 11V30M50 70V89M24 24L34 34M76 24L66 34M24 76L34 66M76 76L66 66',
      'Nét rối': 'M11 57C20 26 49 13 33 50S39 81 54 42S44 89 87 45',
      'Tim phác': 'M52 85C-30 42 34 -8 49 42C76 -22 118 51 43 80',
      'Dấu đúng': 'M13 51L39 76L85 21',
      'Chú ý': 'M34 58L29 21M60 54L78 15M33 77L35 78M54 72L56 73',
      'Vệt sóng': 'M11 51Q21 19 31 51T51 51T71 51T89 51',
      'Xoắn ốc': 'M48 47C30 34 28 66 51 63C91 61 66 10 30 24C-12 41 23 110 83 66',
      'Ghim vị trí': 'M50 88C-21 -4 121 -4 50 88M50 31a10 10 0 1 1 -1 0',
      'Gạch chéo': 'M22 22L78 78M27 81L77 18',
      'Đường bay': 'M10 73C75 82 67 14 41 36C21 54 78 70 84 18M63 29L84 16L88 38',
      'Nét ngoặc': 'M33 17H15V83H33M67 17H85V83H67',
      'Chữ ký': 'M11 71Q53 9 33 44T48 50Q76 28 58 54T88 38M18 83L84 69',
    }).map(([k, d]) => [k, [l(d, red, 5)]]),
  ),
  'Hoa lá': {
    Tulip: [l('M50 42V86L24 62M50 77L74 54', mint, 6), p('M24 16L41 30L50 11L61 30L76 16Q76 58 50 58Q24 58 24 16Z')],
    'Cúc trắng': petals(50, 50, 23, white, 9),
    'Hướng dương': [burst(50, 50, 40, gold, 14, 0.73), o(50, 50, 20, brown), ...face(50, 47)],
    'Lá non': [leaf, l('M15 85L70 29M46 54V33M39 61H62')],
    'Cành hoa': [
      l('M30 87L62 21M40 66L20 47M49 46L78 55', mint, 5),
      ...petals(63, 26, 11),
      ...petals(22, 43, 9, gold),
      ...petals(77, 55, 8, white),
    ],
    'Vòng hoa': Array.from({ length: 9 }, (_, i) =>
      petals(50 + 28 * Math.cos(i * 0.698), 50 + 28 * Math.sin(i * 0.698), 7, [pink, cream, mint][i % 3], 5),
    ).flat(),
    'Cỏ bốn lá': [
      p('M50 50C-10 1 110 1 50 50C99 -10 99 110 50 50C110 99 -10 99 50 50C1 110 1 -10 50 50Z', mint),
      dot(50, 50, 5, gold),
    ],
    'Lá phong': [p('M50 89V69L13 59L26 49L12 28L39 38L50 10L61 38L88 28L74 49L87 59L50 69Z', red)],
    'Hoa hồng': [l('M50 87V45L22 31', mint, 6), o(50, 38, 27, red), l('M28 42Q65 66 66 31Q40 16 39 40L51 38')],
    Sen: [p('M50 79Q21 42 50 12Q79 42 50 79Z'), p('M50 79Q11 74 11 34Q50 39 50 79Q50 39 89 34Q89 74 50 79Z', violet)],
    'Xương rồng': [l('M50 68V21M50 51H26V31M50 43H74V26', mint, 14), p('M24 62H76L69 87H31Z', brown)],
    'Chậu hoa': [
      p('M26 54H74L68 88H32Z', gold),
      l('M50 54V30M50 50L23 32M50 45L76 25'),
      ...petals(48, 27, 11),
      o(22, 32, 8, violet),
      o(76, 24, 9, white),
    ],
    'Dương xỉ': [l('M17 86L82 16M33 69L23 43M34 69L57 76M50 51L40 26M50 51L76 55M66 33L62 15M66 33L86 36', mint, 7)],
    'Bồ công anh': [l('M48 88L44 41'), burst(44, 40, 29, cream, 16, 0.32), o(44, 40, 7, gold), burst(82, 20, 8, white)],
    'Bó lavender': [
      l('M50 87L21 26M50 87L50 15M50 87L79 26', mint, 4),
      o(23, 31, 8, violet, 17),
      o(50, 26, 8, violet, 17),
      o(77, 31, 8, violet, 17),
      heart(50, 70, 10),
    ],
  },
  'Bầu trời': {
    'Trăng non': [p('M69 13C-11 0 -5 110 83 76Q31 71 69 13Z', gold), burst(71, 37, 14, white, 4)],
    'Sao chổi': [p('M22 49L87 10L69 38L88 32L51 78Z', pink), burst(34, 62, 25)],
    'Thổ tinh': [o(50, 50, 28, violet), l('M26 41C-45 106 145 4 73 36', gold, 6)],
    'Cầu vồng': [
      l('M15 66C15 13 85 13 85 66', red, 9),
      l('M24 66C24 25 76 25 76 66', gold, 8),
      l('M33 66C33 37 67 37 67 66', blue, 8),
      o(21, 68, 13),
      o(79, 68, 13),
    ],
    'Mặt trời': [burst(50, 50, 40, gold, 10, 0.65), o(50, 50, 24, cream), ...face(50, 46)],
    'Sấm chớp': [p('M41 41H68L51 60H65L36 89L42 67H28Z', gold), o(50, 34, 37, blue, 20)],
    Mưa: [o(50, 33, 35, blue, 19), l('M27 62L20 79M49 62L42 85M71 62L64 79', blue, 6)],
    'Sao Bắc Đẩu': [
      l('M13 73L32 49L52 47L70 17L87 33L68 59L52 47'),
      ...[
        [13, 73],
        [32, 49],
        [52, 47],
        [70, 17],
        [87, 33],
        [68, 59],
      ].map(([x, y]) => dot(x, y, 5, gold)),
    ],
    'Địa cầu': [o(50, 50, 37, blue), p('M18 34L45 17L38 37L55 41L35 54Z M59 78L49 59L68 43L82 56Z', mint)],
    'Khí cầu': [o(50, 38, 30), o(50, 38, 13, gold, 30), l('M33 63L40 80M67 63L60 80'), box(37, 74, 26, 14, brown)],
    'Hoàng hôn': [o(50, 49, 27, gold), box(11, 51, 78, 20, pink), l('M23 80H72M37 88H58')],
    'Bông tuyết': [
      burst(50, 50, 40, blue, 6, 0.24),
      o(50, 50, 10),
      ...Array.from({ length: 6 }, (_, i) =>
        dot(50 + 32 * Math.sin(i * 1.047), 50 + 32 * Math.cos(i * 1.047), 4, blue),
      ),
    ],
    'Phi thuyền': [
      p('M20 80L29 48Q57 11 88 12Q89 43 52 71Z', white),
      o(63, 36, 10, blue),
      l('M12 71L26 57M27 88L43 72', red, 6),
    ],
    'Cụm sao': [burst(32, 56, 24), burst(67, 30, 19, pink, 4), burst(76, 71, 12, blue, 6)],
    'Gió thu': [l('M12 38H55C77 38 58 6 46 24M18 52H75C95 52 89 26 78 33M31 66H58C82 66 64 91 48 81', blue, 6)],
  },
  'Đồ ăn': {
    'Cà phê': [o(73, 52, 14, cream), p('M17 38H71Q71 80 44 80Q17 80 17 38Z', brown), steam, l('M15 85H77')],
    'Trà sữa': [
      p('M26 33H74L67 87H33Z', cream),
      box(21, 27, 58, 10, pink),
      l('M53 28L68 10', brown, 6),
      dot(44, 64, 5),
      dot(57, 74, 5),
      dot(44, 79, 4),
    ],
    Pizza: [
      p('M14 30Q50 4 86 30L50 89Z', gold),
      l('M15 30Q50 7 85 30', brown, 9),
      dot(38, 37, 7, red),
      dot(59, 45, 6, red),
      dot(49, 61, 5, red),
    ],
    Sushi: [box(16, 40, 68, 34, white, 15), box(11, 26, 78, 25, red, 12), box(40, 26, 20, 48, dark)],
    'Kem ốc quế': [p('M23 39H77L50 90Z', gold), o(50, 34, 25), l('M37 61L59 71M44 72L61 60')],
    'Bánh quy': [
      o(50, 50, 37, cream),
      dot(28, 42, 6, brown),
      dot(53, 23, 4, brown),
      dot(70, 54, 8, brown),
      dot(44, 69, 7, brown),
      dot(48, 47, 4, brown),
    ],
    'Dâu tây': [
      p('M50 87C-26 22 126 22 50 87Z', red),
      burst(50, 26, 21, mint),
      l('M34 46V50M49 56V60M65 46V50M49 72V74', cream),
    ],
    Burger: [
      box(13, 51, 74, 29, gold, 13),
      box(10, 45, 80, 20, brown),
      p('M14 44Q49 -14 86 44Z', gold),
      l('M16 49L30 55L49 48L68 56L84 48', mint, 6),
    ],
    'Bánh vòng': [
      o(50, 50, 38, brown),
      o(50, 46, 34, pink),
      o(50, 46, 12, cream),
      l('M30 28L37 32M59 25L65 22M63 63L70 60M24 52L29 58', white, 4),
    ],
    'Dưa hấu': [
      p('M10 35H90Q50 119 10 35Z', red),
      l('M11 36Q50 119 89 36', mint, 8),
      dot(37, 46),
      dot(50, 56),
      dot(63, 46),
    ],
    'Cơm nắm': [p('M15 77Q6 67 39 22Q50 10 61 22Q94 67 85 77Z', white), box(38, 52, 24, 28, dark)],
    'Bánh mì': [p('M26 82L26 50C-18 1 118 1 74 50V82Z', cream), ...face()],
    'Mì ramen': [
      p('M10 49H90Q50 118 10 49Z', red),
      o(50, 48, 39, gold, 9),
      l('M44 45L84 14M58 47L89 28'),
      o(32, 43, 11),
      dot(32, 43, 4, gold),
    ],
    'Kẹo mút': [
      l('M47 42L74 87', brown, 6),
      o(42, 39, 29, pink),
      l('M39 39Q50 26 57 44Q48 66 29 48Q18 28 42 18', white, 6),
    ],
    'Khoai chiên': [
      l('M28 54L21 23M40 51L38 12M53 55L58 17M65 55L79 22', gold, 11),
      p('M16 41Q50 56 84 41L74 86H26Z', red),
      burst(50, 66, 12),
    ],
  },
  'Sinh nhật': {
    'Bóng bay': [l('M50 60Q38 75 56 87'), o(50, 38, 26, pink, 30), l('M31 37Q31 20 46 17', white, 5)],
    'Nến tiệc': [
      box(36, 38, 28, 50, blue),
      l('M36 56L64 45M36 72L64 61M44 87L64 78', white, 5),
      p('M50 33Q31 30 50 9Q69 30 50 33Z', gold),
    ],
    'Hộp quà': [
      box(17, 40, 66, 46, pink),
      box(11, 31, 78, 16, red),
      box(42, 31, 16, 55, gold),
      l('M50 31C5 18 45 0 50 31C55 0 95 18 50 31', red, 6),
    ],
    'Bánh sinh nhật': [
      box(13, 52, 74, 32),
      box(24, 33, 52, 20, cream),
      l('M50 33V18M17 69H83'),
      dot(50, 15, 4, gold),
      heart(50, 68, 9),
    ],
    'Mũ tiệc': [p('M16 80L50 17L84 80Z', violet), l('M32 53L59 39M23 70L70 53', gold, 7), o(50, 16, 8, pink)],
    'Pháo giấy': [
      p('M15 86L29 34L67 71Z', gold),
      o(48, 51, 20, violet, 14),
      burst(75, 24, 14),
      l('M48 44L42 13M62 49L87 42', red, 5),
    ],
    Cupcake: [
      p('M21 48H79L70 86H30Z', blue),
      p('M17 50Q13 38 26 36Q37 14 54 18Q51 30 72 33Q90 37 82 50Z'),
      l('M38 59L41 77M50 59V77M62 59L59 77'),
    ],
    'Dây cờ': [
      l('M9 24Q50 54 91 24'),
      p('M12 27L36 37L16 62Z'),
      p('M37 38H63L50 73Z', gold),
      p('M64 37L88 27L84 62Z', blue),
    ],
    'Chùm bóng': [
      l('M18 47L50 87L79 47M50 32V87'),
      o(26, 40, 16, red, 19),
      o(74, 40, 16, blue, 19),
      o(50, 31, 17, gold, 21),
    ],
    'Lấp lánh tiệc': [burst(50, 47, 36, violet, 12, 0.44), heart(50, 47, 13, white)],
    'Kèn giấy': [p('M11 62L77 20L87 63L16 76Z', mint), l('M31 52L38 70M49 38L59 67', red, 6)],
    'Bánh lát': [p('M13 44L62 18L87 43V73H13Z', cream), l('M14 44H86M15 59H85', pink, 6), dot(60, 19, 9, red)],
    Pinata: [p('M15 35H53L65 14L86 26V43H74V83H60V65H34V83H19Z', pink), l('M22 46H69M23 55H69', blue, 6), dot(72, 29)],
    'Ngôi sao may mắn': [burst(50, 50, 40, gold, 6, 0.7), heart(50, 48, 15)],
    'Chúc mừng': [
      p('M18 15H82Q74 60 50 60Q26 60 18 15Z', cream),
      l('M50 60V85M30 85H70M24 35H76'),
      dot(44, 26, 4, gold),
    ],
  },
  'Tốt nghiệp': {
    'Mũ cử nhân': [
      box(27, 39, 46, 31, dark),
      p('M9 38L50 16L91 38L50 59Z', blue),
      l('M50 38L83 51V73', gold, 5),
      dot(83, 76, 5, gold),
    ],
    'Bằng khen': [box(10, 19, 80, 58, cream), l('M25 32H75M25 44H65M25 56H56'), o(70, 65, 13, red), burst(70, 65, 9)],
    'Chồng sách': [
      box(16, 17, 61, 22, blue),
      box(25, 39, 61, 22),
      box(12, 61, 61, 22, mint),
      l('M26 28H73M37 50H82M24 72H69', white, 6),
    ],
    'Hoa chúc mừng': [
      p('M15 35L50 91L85 35Z', cream),
      ...petals(29, 37, 10),
      ...petals(70, 37, 10, blue),
      ...petals(50, 26, 11, red),
      heart(50, 68, 10),
    ],
    'Huy chương': [p('M18 11H37L50 37L63 11H82L54 66H46Z', red), o(50, 63, 25, gold), burst(50, 63, 14, white)],
    'Kỷ yếu': [box(19, 11, 62, 78, blue), l('M30 11V89'), burst(55, 41, 16), l('M41 69H69')],
    'Bút chì': [p('M11 89L23 58L70 11L89 30L42 77Z', gold), l('M22 58L42 77M60 21L79 40'), dot(18, 82)],
    'Bảng lớp': [
      box(10, 20, 80, 55, brown),
      box(16, 26, 68, 43, '#326352'),
      l('M29 55L39 35L49 55M33 49H45M59 45H73M66 38V52', white),
    ],
    'Sách mở': [
      p('M10 23Q34 15 50 30Q66 15 90 23V76Q67 69 50 81Q33 69 10 76Z', cream),
      l('M50 30V81M19 39L39 43M61 43L82 39M19 52L39 56M61 56L82 52'),
    ],
    'Cuộn bằng': [
      box(14, 33, 72, 34, cream),
      o(17, 50, 7, white, 17),
      o(84, 50, 7, white, 17),
      box(43, 30, 15, 40, red),
      l('M50 62L39 84M50 62L61 84', red, 6),
    ],
    'Chuông trường': [
      o(50, 75, 10, brown),
      p('M16 73Q30 64 27 39Q30 12 50 18Q70 12 73 39Q70 64 84 73Z', gold),
      dot(50, 14),
    ],
    'Bình thí nghiệm': [
      p('M35 14H65L61 42L85 82H15L39 42Z', blue),
      l('M31 56H69'),
      dot(47, 69, 6, white),
      dot(57, 48, 4, white),
    ],
    'Đèn ý tưởng': [o(50, 39, 28, gold), box(35, 64, 30, 19, blue), l('M42 61L36 35L50 46L64 35L58 61')],
    'Thước kẻ': [box(10, 35, 80, 30, gold), l('M20 35V49M30 35V44M40 35V49M50 35V44M60 35V49M70 35V44M80 35V49')],
    'Ngôi trường': [
      box(12, 42, 76, 42, cream),
      p('M10 43L50 14L90 43Z', red),
      o(50, 33, 8),
      box(42, 58, 16, 26, brown),
      box(19, 53, 14, 14, blue),
      box(67, 53, 14, 14, blue),
    ],
  },
  'Du lịch': {
    Vali: [
      box(35, 11, 30, 19),
      box(11, 25, 78, 53, brown),
      l('M28 27V77M72 27V77'),
      dot(25, 83, 5),
      dot(75, 83, 5),
      heart(50, 49, 14),
    ],
    'Vé bay': [p('M10 29H90V43Q78 50 90 57V71H10V57Q22 50 10 43Z', blue), l('M65 30V70M27 43H52M27 55H43')],
    'Bản đồ': [
      p('M10 26L37 16L63 26L90 16V72L63 84L37 74L10 84Z', mint),
      l('M37 16V74M63 26V84'),
      l('M16 70L37 42L63 60L83 27', red, 5),
    ],
    'Xe du lịch': [
      p('M10 69V45L27 23H69L89 45V69Z', gold),
      box(30, 30, 35, 16, blue),
      o(28, 70, 10, dark),
      o(72, 70, 10, dark),
    ],
    'Máy bay giấy': [p('M10 37L90 11L59 89L44 57L24 72L30 49Z', white), l('M30 49L90 11L44 57L24 72')],
    'Dấu bưu điện': [
      o(44, 50, 34, cream),
      o(44, 50, 26, blue),
      burst(44, 50, 16),
      l('M62 39L91 35M62 49L91 45M62 59L91 55'),
    ],
    'La bàn': [o(50, 50, 39, cream), p('M27 76L44 40L73 24L56 60Z', red), o(50, 50, 5)],
    'Biển xanh': [
      p('M11 57Q21 26 40 39T88 32V83H11Z', blue),
      l('M16 65Q26 48 42 61T83 55', white, 5),
      o(68, 21, 10, gold),
    ],
    'Núi tuyết': [
      p('M10 78L46 14L89 78Z', blue),
      p('M30 43L46 14L66 43L49 37L43 46Z', white),
      p('M48 78L70 41L90 78Z', mint),
    ],
    'Thuyền buồm': [p('M10 64H90L70 84H30Z', brown), p('M49 12L12 57H49Z', pink), p('M56 27L82 57H56Z', white)],
    'Lều trại': [p('M11 80L49 18L89 80Z', gold), p('M33 80L49 46L67 80Z', brown), l('M42 10L58 33M57 10L43 33')],
    'Máy bay': [p('M11 65L35 54L48 39L16 24L27 17L61 26L78 12Q96 8 86 24L70 42L78 77L70 87L55 55L40 69L35 89Z', blue)],
    'Bưu thiếp': [box(10, 20, 80, 60), box(17, 26, 35, 47, mint), o(39, 39, 7, gold), l('M59 40H81M59 51H81M59 62H74')],
    'Cây dừa': [
      l('M38 85Q53 68 50 34', brown, 8),
      p('M50 34Q20 6 10 48L43 36L20 69Q42 69 50 40Q60 71 84 64L57 36L90 42Q80 8 50 34Z', mint),
    ],
    'Đường ray': [
      box(23, 13, 54, 62, red),
      box(30, 23, 40, 24, blue),
      dot(36, 60, 5, white),
      dot(64, 60, 5, white),
      l('M35 75L20 89M65 75L80 89M29 83H71'),
    ],
  },
  'Lễ hội': {
    'Lì xì': [
      box(23, 10, 54, 80, red),
      p('M23 13L50 39L77 13Z', pink),
      o(50, 54, 15, gold),
      box(45, 49, 10, 10, red, 1),
    ],
    'Đèn trung thu': [
      o(50, 47, 36, red, 29),
      o(50, 47, 17, gold, 29),
      box(34, 11, 32, 10),
      box(34, 73, 32, 9),
      l('M50 83V92'),
    ],
    'Cây thông': [
      box(43, 69, 14, 19, brown),
      p('M50 17L24 44H35L15 75H85L65 44H76Z', mint),
      burst(50, 18, 11),
      dot(40, 53, 4, red),
      dot(59, 64, 4, gold),
    ],
    'Bí Halloween': [
      o(50, 55, 38, '#FF8A30', 30),
      l('M50 26L58 11', mint, 8),
      p('M23 51L34 39L41 51Z M59 51L66 39L77 51Z M26 61L44 67L50 61L56 67L74 61Q50 91 26 61Z', dark),
    ],
    Valentine: [box(12, 37, 76, 48, pink), heart(50, 37, 26), l('M15 51L50 71L85 51', white, 5)],
    'Bánh chưng': [box(16, 16, 68, 68, mint), l('M37 17V83M63 17V83M17 37H83M17 63H83', cream, 5)],
    'Hoa mai': [...petals(50, 50, 23, gold, 5), dot(50, 50, 8, red)],
    'Người tuyết': [o(50, 65, 25), o(50, 30, 19), ...face(50, 25), l('M28 49H72', red, 7), dot(50, 60), dot(50, 74)],
    'Tất Giáng sinh': [p('M41 24H75V70Q65 88 18 82Q7 67 41 53Z', red), box(33, 15, 48, 17), burst(57, 51, 11, white)],
    'Kẹo gậy': [l('M30 38C30 6 70 9 70 38V86', red, 15), l('M64 51L76 42M64 71L76 62M40 13L44 25', white, 6)],
    'Pháo hoa': [
      burst(50, 50, 33, red, 12, 0.26),
      o(50, 50, 9, gold),
      burst(20, 20, 10, blue),
      burst(81, 75, 10, pink),
    ],
    'Dơi đêm': [
      p('M10 29Q23 14 41 43L41 29L50 35L59 29V43Q77 14 90 29L86 67Q64 55 50 81Q36 55 14 67Z', violet),
      dot(44, 49),
      dot(56, 49),
    ],
    'Mũ Noel': [p('M18 69Q28 3 62 21L85 49L70 42L80 69Z', red), box(12, 64, 72, 16), o(83, 50, 8)],
    'Quả châu': [l('M50 9V26'), o(50, 57, 31, red), burst(50, 57, 23, white, 6, 0.36), box(39, 16, 22, 11, gold)],
    'Bánh trung thu': [burst(50, 50, 40, brown, 13, 0.87), o(50, 50, 28, gold), ...petals(50, 50, 12, cream, 5)],
  },
  Scrapbook: {
    'Washi tape': [
      p('M9 37L86 24L81 34L90 43L85 51L90 61L13 76L18 64L10 54L16 45Z', pink),
      l('M23 39L37 68M41 35L55 64M59 31L73 60', cream, 6),
    ],
    'Kẹp giấy': [l('M20 63L58 20Q79 3 82 29L41 81Q9 99 14 65L55 17M33 68L67 29', blue, 6)],
    'Ghim đỏ': [l('M51 47L14 87', dark, 5), p('M31 34L62 11L88 36L68 69L22 25Z', red), o(70, 30, 16, pink)],
    'Giấy xé': [
      p('M12 19L87 12L83 77L70 71L58 87L43 78L24 88L15 75Z', cream),
      l('M27 36L69 30M28 50L70 44M29 64L56 60', brown),
    ],
    'Tem thư': [box(20, 11, 60, 78, white), box(27, 19, 46, 61, blue), ...petals(50, 48, 11)],
    'Nhãn dán': [p('M12 50L31 25H88V75H31Z', mint), o(29, 50, 5), l('M46 42H78M46 55H69')],
    'Ghi chú': [p('M18 14H83V64L59 87H18Z', gold), p('M59 87V64H83Z', cream), heart(46, 41, 13)],
    'Khóa kẹp': [box(18, 39, 64, 39, dark), l('M35 51C6 4 94 4 65 51', blue, 6)],
    'Cuộn băng': [o(47, 49, 36, pink), o(47, 49, 21, cream), p('M47 84L87 63V83Z', violet)],
    'Bút máy': [p('M16 86L25 44L67 19L83 34L55 75Z', gold), l('M16 86L43 57M50 29L72 51'), o(43, 57, 5, dark)],
    'Kim băng': [l('M27 71L73 18Q97 20 84 36L37 83Q11 95 16 72L55 28', brown, 6), box(54, 12, 24, 24, blue)],
    'Viền ren': [...Array.from({ length: 5 }, (_, i) => o(18 + i * 16, 54, 9, white)), box(10, 34, 80, 19, violet)],
    'Vé số': [box(11, 31, 78, 38, cream), l('M22 37V63M27 37V63M39 37V63M56 37V63M63 37V63M78 37V63', dark, 4)],
    'Máy chữ': [box(24, 12, 52, 43), p('M22 42H78L89 82H11Z', mint), l('M30 54H70M23 63H77M34 73H66M37 25H63')],
    Kéo: [
      l('M36 61L75 13M64 61L25 13', dark, 7),
      o(28, 70, 15, red),
      o(72, 70, 15, red),
      o(28, 70, 8),
      o(72, 70, 8),
      o(50, 43, 5, gold),
    ],
  },
};
export function slug(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
export const themes = Object.keys(groups);
export const stickers = Object.entries(groups).flatMap(([group, items]) =>
  Object.entries(items).map(([name, parts]) => {
    const id = slug(group + ' ' + name).replaceAll(' ', '-');
    const keywords = slug(
      [
        name,
        group,
        group === 'Dễ thương' ? 'cute kawaii' : '',
        name.includes('tim') ? 'heart love' : '',
        name === 'Tai thỏ' ? 'bunny ears rabbit' : '',
      ].join(' '),
    );
    return {
      id,
      name,
      group,
      parts,
      keywords,
      ratio: 1,
      viewBox: '0 0 100 100',
      path: 'vector:' + id,
      recolor: group === 'Vẽ tay',
      source: 'original',
      license: 'original',
    };
  }),
);
export const library = new Map(stickers.map((s) => [s.id, s]));
