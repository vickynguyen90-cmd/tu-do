// Công thức má hồng và son: đánh một màu hoặc mix nhiều màu, theo thứ tự từng lớp.
(function (root) {
  const R = typeof module !== 'undefined' ? require('./rules.js') : root.Rules;
  // Thứ tự trong danh sách cũng là thứ tự đánh: kem trước phấn, son lì trước son bóng.
  const TEXTURES = { blush: { cream: 'Kem', powder: 'Phấn' }, lip: { matte: 'Lì', tint: 'Tint', satin: 'Có dưỡng', gloss: 'Bóng' } };
  const DEFAULT = { blush: 'powder', lip: 'satin' };
  const NARS = 'm-nars-hot-take', DG = 'm-dg-demure-rose', QUE = 'm-love-lust-cam-que', PAS = 'm-maybelline-passionate',
    CE = 'm-3ce-hong', MOCHA = 'm-pinkpunk-mocha', DAO = 'm-cheeryep-c705', NEP = 'm-timephoria-neptune';
  const APPLE = 'Gò má, tán chéo lên thái dương', WIDE = 'Cả vùng má, tán rộng và mỏng', CENTER = 'Giữa gò má, một vùng nhỏ',
    OUTER = 'Phía ngoài gò má, sát chân tóc', HIGH = 'Điểm cao nhất của xương gò má';

  // [mã, tên, tông, độ đậm, dịp, các lớp [món, vùng, nhiệm vụ]]
  const BLUSH = [
    ['x1', 'San hô phủ đào', 'warm', 1, ['cafe', 'date', 'travel', 'beach'], [[NARS, APPLE, 'Lớp nền, cho má hồng san hô tự nhiên'], [DAO, 'Phủ chồng lên lớp kem, dừng ở điểm cao gò má', 'Giữ lớp kem lâu trôi và thêm chút ánh nhũ']]],
    ['x2', 'Cam quế công sở', 'warm', 2, ['work', 'cafe'], [[QUE, APPLE, 'Lớp nền, làm ấm da'], [PAS, APPLE, 'Hạ bớt sắc cam thành hồng đất và giữ màu']]],
    ['x3', 'Má ửng nắng', 'warm', 1, ['travel', 'beach'], [[QUE, 'Hai gò má, quét rất nhẹ qua sống mũi', 'Tạo màu nền như vừa đi nắng về'], [NARS, CENTER, 'Thêm sắc hồng tươi cho má đỡ nâu']]],
    ['x4', 'Nude trầm', 'warm', 2, ['work', 'cafe'], [[NEP, WIDE, 'Lớp nền nude, làm da trông mịn'], [MOCHA, OUTER, 'Tạo chiều sâu, cho gò má rõ nét']]],
    ['x5', 'Cam đất dự tiệc', 'warm', 3, ['party', 'date'], [[QUE, APPLE, 'Lớp nền ấm'], [MOCHA, OUTER, 'Tạo khối nhẹ ở phía ngoài má'], [DAO, HIGH, 'Bắt sáng khi lên hình']]],
    ['x6', 'Hồng dâu trong veo', 'cool', 1, ['cafe', 'date', 'beach'], [[DG, CENTER, 'Lớp nền hồng tươi, chấm ít rồi vỗ tan'], [CE, WIDE, 'Làm dịu sắc dâu và nối viền cho mềm']]],
    ['x7', 'Hồng đất sang', 'cool', 2, ['work', 'date', 'cafe'], [[DG, APPLE, 'Cho má có sức sống'], [PAS, APPLE, 'Hạ độ tươi thành hồng đất, giữ màu cả ngày']]],
    ['x8', 'Hồng khói dự tiệc', 'cool', 3, ['party', 'date'], [[DG, APPLE, 'Lớp nền đậm màu'], [MOCHA, OUTER, 'Tạo chiều sâu, cho gò má rõ nét'], [CE, HIGH + ', dùng nửa ô nhũ', 'Bắt sáng khi lên hình']]],
    ['x9', 'Hồng sương công sở', 'cool', 2, ['work', 'cafe'], [[NEP, WIDE, 'Lớp nền nude, làm da trông mịn'], [CE, CENTER, 'Thêm sắc hồng cho mặt sáng hơn']]],
    ['x10', 'Hai sắc hồng tươi', 'cool', 1, ['date', 'party', 'travel', 'beach'], [[NARS, WIDE, 'Lớp nền san hô nhạt'], [DG, CENTER, 'Điểm nhấn đậm ở giữa, cho má căng']]],
    ['x11', 'Đào sữa', 'warm', 1, ['cafe', 'travel', 'work'], [[NEP, APPLE, 'Lớp nền nude ấm'], [DAO, CENTER, 'Thêm sắc đào và ánh nhũ mịn']]],
    ['x12', 'Má đào căng mọng', 'warm', 1, ['cafe', 'date', 'travel', 'party'], [[NARS, WIDE, 'Lớp nền san hô tươi'], [DAO, APPLE, 'Phủ sắc đào, giữ lớp kem lâu trôi'], [CE, HIGH + ', dùng nửa ô nhũ', 'Bắt sáng, má trông căng']]],
    ['x13', 'Má dâu sữa', 'cool', 1, ['cafe', 'date', 'travel', 'party'], [[DG, CENTER, 'Hồng dâu tươi, chấm ít rồi vỗ tan'], [CE, WIDE, 'Phủ hồng sữa cho màu trong và mềm viền'], [DAO, HIGH, 'Ánh nhũ đào, bắt sáng']]],
    ['x14', 'Hồng sữa công sở', 'cool', 1, ['work', 'cafe'], [[NARS, CENTER, 'Chấm thật ít, cho má có sức sống'], [CE, CENTER, 'Phủ hồng sữa, màu nhẹ và sáng mặt']]],
    ['x15', 'Cam mật ong', 'warm', 1, ['cafe', 'date', 'travel', 'party'], [[QUE, 'Cả vùng má, một lớp thật mỏng', 'Làm ấm da, tạo khối rất nhẹ'], [NARS, CENTER, 'Sắc san hô tươi cho má khỏi nâu'], [DAO, HIGH, 'Ánh nhũ đào, bắt sáng']]],
    ['x16', 'Hồng san hô toả sáng', 'cool', 1, ['cafe', 'date', 'travel', 'party'], [[NARS, WIDE, 'Lớp nền tươi'], [DG, CENTER, 'Điểm hồng dâu ở giữa, cho má căng'], [CE, HIGH + ', dùng nửa ô nhũ', 'Bắt sáng khi lên hình']]],
    ['s1', 'Một màu san hô', 'warm', 1, ['cafe', 'travel', 'beach', 'date'], [[NARS, APPLE, 'Một lớp là đủ tươi']]],
    ['s2', 'Một màu dâu', 'cool', 2, ['cafe', 'date', 'party', 'beach', 'travel'], [[DG, CENTER, 'Màu lên đậm, chấm thật ít rồi vỗ tan ra']]],
    ['s3', 'Một màu cam quế', 'warm', 2, ['work', 'cafe', 'travel', 'beach'], [[QUE, APPLE, 'Làm ấm da, hợp đồ be và nâu']]],
    ['s4', 'Một màu hồng đất', 'warm', 2, ['work', 'cafe'], [[PAS, APPLE, 'Màu trung tính, dễ đi với mọi màu son']]],
    ['s5', 'Một màu hồng sữa', 'cool', 1, ['party', 'work', 'cafe', 'date', 'travel'], [[CE, CENTER, 'Má hồng nhẹ, mặt sáng hơn']]],
    ['s6', 'Một màu mocha', 'warm', 3, ['party', 'date', 'work'], [[MOCHA, APPLE, 'Hồng nâu trầm, đánh mỏng rồi đắp thêm']]],
    ['s7', 'Một màu đào nhũ', 'warm', 1, ['party', 'cafe', 'date', 'travel'], [[DAO, CENTER, 'Hồng đào có ánh nhũ, trông tươi']]],
    ['s8', 'Một màu nude', 'warm', 1, ['work', 'cafe', 'travel'], [[NEP, APPLE, 'Nhẹ như không đánh má, viền mềm']]],
  ];

  const MOOE = 'l-mooekiss-s05', BUR = 'l-burberry-105', DIOR = 'l-dior-720', YSL = 'l-ysl-104', AFT = 'l-nars-afterglow', ROM = 'l-romand-blur-fudge',
    LUCKY = 'l-nars-136', MAC = 'l-mac-683', LAN = 'l-lancome-37', DGR = 'l-dg-do', DGB = 'l-dg-bong', VANG = 'l-whoo-wine-red', W18 = 'l-whoo-18';
  const FULL = 'Cả môi, tán mềm viền bằng ngón tay', THIN = 'Cả môi, một lớp thật mỏng', INNER = 'Lòng môi, tán dần ra ngoài', MID = 'Giữa môi dưới, một chấm nhỏ', OVER = 'Cả môi, chấm chứ đừng miết';
  const LIP = [
    ['lx1', 'Mocha môi bóng', 'warm', 2, ['work', 'cafe', 'date'], [[MAC, FULL, 'Màu nền hồng nâu dịu'], [AFT, MID, 'Cho môi bóng và đầy hơn']]],
    ['lx2', 'Mocha lòng đỏ', 'warm', 3, ['party', 'date'], [[MAC, FULL, 'Màu nền hồng nâu, làm viền môi mềm'], [YSL, INNER, 'Điểm đỏ cam ở lòng môi, mặt sáng hơn']]],
    ['lx3', 'Hồng đất lòng dâu', 'cool', 2, ['work', 'cafe', 'date'], [[DIOR, THIN, 'Màu nền hồng đất, dịu cho đi làm'], [ROM, INNER, 'Thêm sắc hồng tươi ở lòng môi']]],
    ['lx4', 'Hồng đất căng mọng', 'cool', 1, ['work', 'cafe', 'travel'], [[DIOR, THIN, 'Màu nền hồng đất'], [LAN, OVER, 'Phủ bóng nhẹ, môi trông mọng']]],
    ['lx5', 'Rượu vang lòng đỏ', 'cool', 3, ['party', 'date'], [[LUCKY, FULL, 'Màu nền đỏ rượu, tạo chiều sâu'], [BUR, INNER, 'Đỏ tươi ở lòng môi cho đỡ già']]],
    ['lx6', 'Dâu mọng nước', 'cool', 1, ['cafe', 'date', 'travel', 'beach'], [[ROM, INNER, 'Màu hồng dâu bám môi'], [LAN, OVER, 'Phủ bóng, môi đỡ khô']]],
    ['lx7', 'Dưa hấu tan trong', 'cool', 2, ['cafe', 'date', 'travel'], [[ROM, THIN, 'Nền hồng mềm viền'], [MOOE, INNER, 'Đỏ dưa hấu bóng ở lòng môi']]],
    ['lx8', 'Đỏ quyền lực', 'neutral', 3, ['party'], [[DGR, FULL, 'Đỏ rõ nét, là điểm nhấn của cả mặt'], [DGB, OVER, 'Khoá màu và tạo độ bóng']]],
    ['lx9', 'Nude ấm lòng san hô', 'warm', 1, ['cafe', 'travel', 'work'], [[YSL, INNER + ', chấm rất ít', 'Chút đỏ cam cho môi tươi'], [AFT, OVER, 'Nude bóng làm dịu sắc đỏ']]],
    ['lx10', 'Hồng đất pha mocha', 'warm', 2, ['work', 'cafe', 'travel'], [[DIOR, THIN, 'Nền hồng đất mềm'], [MAC, INNER, 'Thêm sắc nâu cho màu ấm lên']]],
    ['lx11', 'Vang đỏ ba lớp', 'cool', 3, ['party'], [[LUCKY, FULL, 'Màu nền đỏ rượu'], [ROM, INNER, 'Hồng tươi cho lòng môi sáng lên'], [DGB, MID, 'Bắt sáng, môi trông đầy hơn']]],
    ['lx12', 'Hồng nude bóng', 'warm', 1, ['work', 'cafe', 'date', 'travel', 'beach'], [[ROM, INNER + ', chấm rất ít', 'Chút hồng tươi cho môi có sức sống'], [AFT, OVER, 'Nude bóng, màu nhẹ và ấm lại']]],
    ['lx13', 'Cherry mọng', 'cool', 2, ['party', 'date', 'cafe', 'travel'], [[ROM, THIN, 'Nền hồng mềm viền'], [BUR, INNER, 'Đỏ hồng tan dần từ lòng môi'], [DGB, MID, 'Bắt sáng, môi trông đầy hơn']]],
    ['lx14', 'San hô mọng', 'warm', 2, ['party', 'date', 'cafe', 'travel'], [[YSL, INNER + ', tán mỏng', 'Đỏ cam tươi, mặt sáng lên'], [MOOE, INNER, 'Thêm lớp đỏ trong và bóng'], [DGB, MID, 'Bắt sáng, môi trông đầy hơn']]],
    ['lx15', 'Đào hồng ba lớp', 'warm', 2, ['party', 'date', 'cafe', 'travel'], [[ROM, THIN, 'Nền hồng mềm viền'], [YSL, INNER + ', chấm rất ít', 'Điểm đỏ cam cho môi tươi'], [AFT, MID, 'Bóng nhẹ, làm dịu cả hai màu']]],
    ['lx16', 'Thạch dâu', 'cool', 1, ['cafe', 'date', 'party', 'travel'], [[ROM, THIN, 'Nền hồng dâu mềm viền'], [LAN, OVER, 'Phủ hồng trong, môi mọng'], [DGB, MID, 'Bắt sáng, môi trông đầy hơn']]],
    ['lx17', 'Hồng đất ửng vang', 'cool', 1, ['work', 'cafe', 'date'], [[W18, THIN, 'Màu nền hồng đất'], [VANG, INNER + ', chấm rất ít', 'Ửng đỏ ở lòng môi, có dưỡng nên đỡ khô']]],
    ['lx18', 'Vang trong mọng', 'cool', 2, ['party', 'date', 'cafe', 'travel'], [[ROM, THIN, 'Nền hồng tươi, giữ cho màu vang không bị già'], [VANG, INNER, 'Đỏ vang tan dần từ lòng môi'], [DGB, MID, 'Bắt sáng, môi trông đầy hơn']]],
    ['lx19', 'Hồng đất phủ bóng', 'warm', 1, ['work', 'cafe', 'travel'], [[W18, THIN, 'Màu nền hồng đất'], [AFT, OVER, 'Nude bóng, màu nhẹ và ấm lại']]],
    ['lx20', 'Hồng đất lòng san hô', 'warm', 2, ['cafe', 'date', 'travel', 'party'], [[W18, THIN, 'Màu nền hồng đất'], [YSL, INNER + ', chấm rất ít', 'Điểm đỏ cam cho môi tươi'], [AFT, MID, 'Bóng nhẹ, nối các màu lại']]],
    ['ls11', 'Một màu đỏ vang có dưỡng', 'cool', 2, ['party', 'date', 'cafe'], [[VANG, FULL + ', một lớp mỏng', 'Đỏ vang trong, đánh mỏng thì không bị già']]],
    ['ls12', 'Một màu hồng đất mềm', 'cool', 1, ['work', 'cafe', 'travel'], [[W18, FULL, 'Dễ đi với đồ công sở, cây nhỏ gọn mang theo được']]],
    ['ls1', 'Một màu dưa hấu lạnh', 'cool', 2, ['party', 'cafe', 'date', 'travel', 'beach'], [[MOOE, FULL, 'Đỏ bóng, trông tươi']]],
    ['ls2', 'Một màu đỏ hồng', 'cool', 3, ['party', 'date'], [[BUR, FULL, 'Đỏ hồng có dưỡng, dễ đánh']]],
    ['ls3', 'Một màu hồng đất', 'cool', 2, ['work', 'cafe', 'travel'], [[DIOR, FULL, 'Dễ đi với đồ công sở']]],
    ['ls4', 'Một màu đỏ cam', 'warm', 3, ['party', 'date'], [[YSL, FULL, 'Mặt sáng, hợp hôm mặc đồ đơn giản']]],
    ['ls5', 'Một màu nude bóng', 'warm', 1, ['party', 'date', 'work', 'cafe', 'travel', 'beach'], [[AFT, FULL, 'Nhẹ nhàng, dặm lại không cần gương']]],
    ['ls6', 'Một màu hồng dâu', 'cool', 1, ['cafe', 'travel', 'beach', 'date'], [[ROM, FULL, 'Hồng tươi, viền mờ']]],
    ['ls7', 'Một màu đỏ rượu', 'cool', 3, ['party', 'date'], [[LUCKY, FULL, 'Trầm và sang, hợp buổi tối']]],
    ['ls8', 'Một màu mocha lì', 'warm', 2, ['work', 'cafe', 'date'], [[MAC, FULL, 'Hồng nâu dịu, hợp đồ be, nâu']]],
    ['ls9', 'Một màu mọng nước', 'cool', 1, ['work', 'cafe', 'travel', 'beach'], [[LAN, FULL, 'Hồng trong, có dưỡng']]],
    ['ls10', 'Một màu đỏ thuần', 'neutral', 3, ['party'], [[DGR, FULL, 'Đỏ rõ nét, đánh kỹ viền']]],
  ];
  // Mắt: mỗi bước là một ô trong bảng, viết 'món#ô', ô đếm từ trái qua, từ trên xuống.
  const U = n => 'e-ucanbe#' + n, E = n => 'e-3ce-auto-focus#' + n, L = n => 'e-lancome-4#' + n;
  const LID = 'Cả bầu mắt', CREASE = 'Từ mí lên tới nếp gấp mắt, tán mềm', TAIL = 'Đuôi mắt, sát chân mi', MIDDLE = 'Giữa bầu mắt, chấm bằng đầu ngón tay', BAG = 'Bọng mắt dưới, một đường mảnh', INNERC = 'Đầu mắt';
  const EYE = [
    ['ex1', 'Đào nhẹ', 'warm', 1, ['work', 'cafe', 'travel'], [[E(1), LID, 'Làm sáng và đều màu mí'], [E(3), CREASE, 'Sắc hồng đào nhẹ, mắt tươi']]],
    ['ex2', 'Hồng sương', 'cool', 1, ['work', 'cafe', 'travel'], [[E(5), LID, 'Hồng be ánh nhẹ, mắt sáng'], [E(4), TAIL, 'Viền mềm thay kẻ mắt']]],
    ['ex3', 'Nâu sữa', 'warm', 1, ['work', 'cafe', 'travel'], [[U(6), LID, 'Màu nền nâu sữa, gần với màu da'], [U(14), TAIL, 'Viền nâu mềm, mắt rõ mà không gắt']]],
    ['ex4', 'Hồng phấn nhẹ', 'cool', 1, ['work', 'cafe', 'beach'], [[U(11), LID, 'Hồng nhạt, sáng bầu mắt'], [U(2), CREASE, 'Thêm chút hồng, tán thật mỏng']]],
    ['ex5', 'Nắng champagne', 'warm', 1, ['beach', 'travel', 'cafe'], [[E(1), LID, 'Làm sáng và đều màu mí'], [E(2), MIDDLE, 'Nhũ champagne bắt nắng']]],
    ['ex6', 'Ánh ngọc trai', 'cool', 1, ['beach', 'travel', 'work'], [[L(4), LID, 'Màu kem lì, làm sáng mí'], [L(2), INNERC, 'Ánh ngọc trai, mắt trông to và tỉnh']]],
    ['ex7', 'Hồng đào lấp lánh', 'warm', 1, ['cafe', 'date', 'travel', 'party'], [[E(1), LID, 'Làm sáng và đều màu mí'], [E(3), CREASE, 'Màu chính hồng đào'], [E(8), TAIL, 'Tạo khối, mắt sâu nhẹ'], [E(6), MIDDLE, 'Nhũ hồng lấp lánh, điểm nhấn']]],
    ['ex8', 'Hồng khói mơ màng', 'cool', 1, ['cafe', 'date', 'travel', 'party'], [[E(5), LID, 'Hồng be ánh nhẹ'], [E(4), CREASE, 'Màu chính hồng tím nhạt'], [E(8), TAIL, 'Tạo khối ở đuôi mắt'], [E(6), MIDDLE, 'Nhũ hồng lấp lánh, điểm nhấn']]],
    ['ex9', 'Cam đào trong trẻo', 'warm', 1, ['cafe', 'date', 'travel'], [[U(3), LID, 'Màu nền be ấm'], [U(7), CREASE, 'Màu chính cam đào, tán mỏng'], [U(14), TAIL, 'Tạo khối nâu mềm'], [E(2), BAG, 'Nhũ champagne, mắt cười kiểu Hàn']]],
    ['ex10', 'Hồng phấn trong veo', 'cool', 1, ['cafe', 'date', 'travel'], [[U(11), LID, 'Màu nền hồng nhạt'], [U(4), CREASE, 'Màu chính hồng phấn'], [U(8), TAIL, 'Tím mận nhạt, tạo khối'], [L(2), BAG, 'Ánh ngọc trai, mắt cười kiểu Hàn']]],
    ['ex11', 'Nâu hồng lấp lánh', 'cool', 2, ['party', 'date'], [[E(1), LID, 'Làm sáng và đều màu mí'], [E(9), CREASE, 'Nâu hồng có nhũ mịn'], [E(7), TAIL, 'Tạo khối nâu đỏ'], [E(6), MIDDLE, 'Nhũ hồng to hạt, nổi khi lên hình']]],
    ['ex12', 'Nâu đồng sáng', 'warm', 2, ['party', 'date'], [[L(4), LID, 'Màu kem lì, làm sáng mí'], [U(7), CREASE, 'Cam nâu nối màu cho mềm'], [L(3), TAIL, 'Nâu đồng có nhũ, tạo khối'], [L(2), INNERC + ' và bọng mắt dưới', 'Ánh ngọc trai, bắt sáng']]],
    ['ex13', 'Tím khói', 'cool', 3, ['party'], [[L(4), LID, 'Màu kem lì, làm sáng mí'], [U(13), CREASE, 'Xám tím làm màu chính'], [L(1), TAIL, 'Tím nâu có nhũ, tạo khối'], [U(5), 'Sát chân mi, một đường mảnh', 'Xanh đen thay kẻ mắt']]],
    ['ex14', 'Đỏ rượu', 'cool', 3, ['party'], [[U(1), LID, 'Làm sáng và đều màu mí'], [U(15), CREASE, 'Hồng đỏ đất làm màu chính'], [U(12), TAIL, 'Đỏ rượu, tạo khối'], [E(2), MIDDLE, 'Nhũ champagne cho mắt khỏi nặng']]],
    ['ex15', 'Cam đất', 'warm', 3, ['party', 'travel'], [[U(3), LID, 'Màu nền be ấm'], [U(9), CREASE, 'Cam đất làm màu chính'], [U(10), TAIL, 'Nâu đậm, tạo khối'], [E(2), MIDDLE, 'Nhũ champagne cho mắt khỏi nặng']]],
    ['es1', 'Một ô hồng đào', 'warm', 1, ['work', 'cafe', 'travel', 'beach', 'date'], [[E(3), CREASE, 'Một lớp là mắt tươi']]],
    ['es2', 'Một ô hồng be ánh nhẹ', 'cool', 1, ['work', 'cafe', 'travel', 'beach', 'date'], [[E(5), LID, 'Sáng mắt, đánh nhanh']]],
    ['es3', 'Một ô nâu hồng nhũ', 'warm', 2, ['party', 'date', 'cafe'], [[E(9), CREASE, 'Có sẵn độ đậm và nhũ mịn']]],
    ['es4', 'Một ô ngọc trai', 'cool', 1, ['party', 'date', 'cafe', 'travel', 'beach'], [[L(2), LID, 'Ánh nhẹ, bắt sáng']]],
    ['es5', 'Một ô nâu sữa', 'warm', 1, ['work', 'cafe'], [[U(6), CREASE, 'Tự nhiên, gần với màu da']]],
  ];
  const shape = list => list.map(([id, name, tone, level, occ, steps]) => ({ id, name, tone, level, occ, steps: steps.map(([ref, zone, role]) => { const [item, pan] = ref.split('#'); return { item, ...(pan ? { pan: Number(pan) } : {}), zone, role }; }) }));
  const MIXES = { blush: shape(BLUSH), lip: shape(LIP), eye: shape(EYE) };

  // Gu của người dùng: tươi, trong, sáng màu. Các cách trầm này vẫn có, nhưng ra ít.
  const DEEP = new Set(['x4', 'x5', 's6', 'lx2', 'lx5', 'lx10', 'lx11', 'ls7', 'ls8', 'ex13', 'ex14', 'ex15']);

  // Màu nổi nhất của bộ đồ quyết định tông và các cách được ưu tiên.
  const LINKS = {
    pink: ['cool', 'hồng', ['x7', 'lx7', 'lx13', 'x6', 'x10', 'x13', 'x14', 'lx3', 'lx4', 'lx6', 'lx16', 'ex4', 'ex8', 'ex10']],
    red: ['cool', 'đỏ', ['x9', 'x7', 'x13', 'x16', 'lx17', 'lx18', 'lx13', 'ex2', 'ex8', 'ex11']],
    cool: ['cool', 'xanh, tím', ['x16', 'lx13', 'lx16', 'x9', 'x13', 'x14', 'lx4', 'lx6', 'lx17', 'ex2', 'ex6', 'ex8']],
    green: ['warm', 'xanh lá', ['x2', 'lx20', 'ex12', 'x1', 'x11', 'x12', 'lx9', 'lx14', 'lx19', 'ex1', 'ex7', 'ex9']],
    sunny: ['warm', 'cam, vàng', ['x2', 'x11', 'ex1', 'ex3', 'ex7', 'ex12', 'x1', 'x12', 'x15', 'lx9', 'lx14', 'lx15', 'ex5', 'ex9']],
    earth: ['warm', 'be, nâu', ['x12', 'lx15', 'lx20', 'ex7', 'x2', 'x11', 'x15', 'lx1', 'lx12', 'lx19', 'ex3', 'ex9', 'ex12']],
    grey: ['cool', 'xám, xanh jean, navy', ['x13', 'lx13', 'lx18', 'ex11', 'x9', 'x14', 'x16', 'lx3', 'lx4', 'lx17', 'ex2', 'ex6', 'ex8']],
    dark: ['', 'đen', ['x7', 'x11', 'lx3', 'lx12', 'ex11', 'ex12', 'x12', 'x13', 'x16', 'lx7', 'lx13', 'lx14', 'lx16', 'ex2', 'ex7', 'ex8']],
    white: ['', 'trắng', ['x16', 'lx14', 'lx15', 'lx16', 'ex7', 'ex8', 'x11', 'x12', 'x13', 'lx6', 'lx9', 'lx12', 'ex1', 'ex2', 'ex10']],
  };
  const ACCENT = { pink: 'pink', red: 'red', blue: 'cool', purple: 'cool', green: 'green', orange: 'sunny', yellow: 'sunny' };
  // Món gần mặt được xét trước: áo, áo khoác, rồi tới quần váy.
  function link(items) {
    const wear = ['top', 'coat', 'bottom'].flatMap(c => items.filter(i => i.cat === c)), hot = wear.find(i => ACCENT[i.color]);
    const tone = R.outfitTone(items), has = c => wear.some(i => i.color === c);
    const key = hot ? ACCENT[hot.color] : tone === 'warm' ? 'earth' : tone === 'cool' ? 'grey' : has('black') ? 'dark' : 'white';
    return { key, tone: LINKS[key][0] || 'neutral', color: LINKS[key][1], like: LINKS[key][2], item: hot || null };
  }
  // Nói vì sao make up này đi với bộ này, theo đúng cách đã chọn.
  function why(items, mixes) {
    const l = link(items), t = mixes.filter(Boolean).map(m => m.tone).filter(x => x !== 'neutral');
    if (!items.length || !mixes.some(Boolean)) return '';
    const start = l.item ? `${l.item.name} là màu nổi nhất của bộ` : l.key === 'dark' ? 'Bộ này chủ yếu màu đen' : l.key === 'white' ? 'Bộ này sáng và ít màu' : `Bộ này ngả ${l.color}`;
    const tone = t.length && t.every(x => x === t[0]) ? (t[0] === 'warm' ? 'make up đi tông đào, nâu ấm' : 'make up đi tông hồng mát') : 'make up pha cả hồng và đào';
    return `${start}, nên ${tone}${l.key === 'dark' ? ' cho mặt sáng lên' : l.item ? ' cho ăn với món đó' : ' cho liền màu với đồ'}.`;
  }

  const textureOf = c => !TEXTURES[c.type] ? '' : TEXTURES[c.type][c.texture] ? c.texture : DEFAULT[c.type];
  const order = c => Object.keys(TEXTURES[c.type] || {}).indexOf(textureOf(c));
  // Ô được chỉ trong bảng; bảng bị xoá bớt ô thì vẫn nhận đúng ô còn lại.
  const shadeOf = (c, pan) => pan ? c.shades.find(x => x.pan === pan) : c.shades[0];

  // Món tự thêm sau này chưa có công thức riêng thì vẫn đánh được một mình.
  function all(cosmetics, type = 'blush') {
    const mine = cosmetics.filter(c => c.type === type && c.shades.length), by = new Map(mine.map(c => [c.id, c]));
    const known = new Set(MIXES[type].flatMap(m => m.steps.map(s => s.item)));
    const own = mine.filter(c => !known.has(c.id)).map(c => ({ id: 'o-' + c.id, name: 'Một màu ' + c.name, tone: R.shadeTone(c.shades[0].hex), level: c.intensity || 2, occ: [], steps: [{ item: c.id, zone: { lip: FULL, eye: CREASE }[type] || APPLE, role: 'Một lớp mỏng, thiếu thì đắp thêm' }] }));
    return MIXES[type].concat(own).filter(m => m.steps.every(s => by.has(s.item) && shadeOf(by.get(s.item), s.pan))).map(m => ({
      ...m,
      // Xếp theo chất, kể cả khi người dùng đổi nhãn chất.
      steps: m.steps.map(s => ({ ...s, cosmetic: by.get(s.item), shade: shadeOf(by.get(s.item), s.pan) })).sort((a, b) => order(a.cosmetic) - order(b.cosmetic)),
    }));
  }

  function tips(mix, ctx = {}) {
    const t = mix.steps.map(s => textureOf(s.cosmetic)), out = [];
    if (mix.steps[0]?.cosmetic.type === 'eye') {
      const glitter = mix.steps.some(s => /nhũ/i.test(s.shade.label));
      out.push(mix.steps.length > 1 ? 'Phủi bớt phấn trên cọ rồi mới đánh, tán mềm chỗ hai màu giáp nhau.' : 'Phủi bớt phấn trên cọ, tán từ chân mi lên.');
      if (glitter) out.push('Nhũ chấm bằng đầu ngón tay cho bám, đừng đánh sát lòng mắt, nhất là khi đeo lens.');
      return out;
    }
    if (mix.steps[0]?.cosmetic.type === 'lip') {
      if (t.includes('matte')) out.push('Thoa dưỡng trước, chờ thấm rồi thấm bớt dầu, son lì mới bám đều.');
      if (mix.steps.length > 1) out.push('Bặm môi vào khăn giấy sau lớp đầu, rồi mới đánh lớp tiếp theo.');
      if (t.includes('gloss')) out.push('Son bóng dễ trôi khi ăn uống, mang theo để dặm lại.');
      return out;
    }
    if (t.includes('cream')) out.push(t.includes('powder') ? 'Đánh kem lúc nền chưa phủ phấn, dặm phấn phủ mỏng rồi mới tới má phấn.' : 'Đánh kem lúc nền chưa phủ phấn, xong thì dặm phấn phủ thật mỏng.');
    else out.push('Phủ phấn nền trước rồi mới đánh má phấn, cho màu khỏi loang.');
    if (t.includes('cream')) out.push('Vỗ nhẹ bằng ngón tay hoặc mút, đừng kéo, để lớp nền khỏi trôi.');
    if (mix.steps.length > 1) out.push('Mỗi lớp đánh mỏng bằng nửa bình thường, vì các màu chồng lên nhau sẽ đậm dần.');
    if (['hot'].includes(ctx.place) || ctx.occasion === 'beach') out.push('Trời nóng dễ trôi, đánh thật mỏng và mang theo để dặm lại.');
    return out;
  }

  // mode: 'mix' ưu tiên nhiều màu, 'one' chỉ một màu.
  function suggest(cosmetics, items, ctx, opts = {}) {
    const rand = opts.random || Math.random, list = all(cosmetics, opts.type), avoid = opts.avoid || [];
    const l = link(items), tone = opts.tone || l.tone, level = ctx.occasion === 'party' && ctx.dresscode !== 'pastel' ? 2 : 1;
    const light = ctx.place === 'hot' || ctx.occasion === 'beach';
    let pool = list.filter(m => opts.mode === 'one' ? m.steps.length === 1 : m.steps.length > 1);
    if (light) { const p = pool.filter(m => m.steps.length <= 2); if (p.length) pool = p; }
    if (!pool.length) pool = list;
    if (!pool.length) return null;
    const score = m => (m.occ.includes(ctx.occasion) ? 3 : m.occ.length ? -6 : 0) + (tone === 'neutral' || m.tone === 'neutral' ? 0 : m.tone === tone ? 2.5 : -2.5)
      - (DEEP.has(m.id) ? 3 : 0) + (l.like.includes(m.id) && (ctx.occasion === 'work' || light || m.steps.length > 2) ? 1.2 : 0)
      // Đi làm thì nhẹ, ít lớp; đi chơi thì đủ lớp và có bắt sáng.
      + (ctx.occasion === 'work' ? (m.steps.length > 2 ? -3 : 0) : !light && m.steps.length > 2 ? 2.5 : 0)
      - (opts.with === 3 && m.level === 3 ? 8 : 0)   // má đã đậm thì môi dịu lại
      - Math.abs(m.level - level) - (avoid.includes(m.id) ? 6 : 0) + rand() * 2.5;
    return pool.map(m => [score(m), m]).sort((a, b) => b[0] - a[0])[0][1];
  }

  const api = { TEXTURES, MIXES, DEEP, shadeOf, textureOf, all, tips, suggest, link, why };
  if (typeof module !== 'undefined') module.exports = api; else root.Mix = api;
})(this);
