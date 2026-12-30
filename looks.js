// Bộ Claude phối sẵn bằng cách nhìn ảnh. Chỉ có mã món, không có ảnh.
(function (root) {
  'use strict';
  const R = typeof require === 'function' ? require('./rules.js') : root.Rules;
  const LOOKS = [
    {"id":"p1","occ":["work"],"ids":["f-20261229140239","f-20261229145357","f-20261229141903","f-20261229151625","f-20261229140249"],"note":"Sơ vin gọn, xắn tay tới khuỷu, mở 1 nút"},
    {"id":"p2","occ":["work"],"ids":["f-20261229145427","f-20261229152111","f-20261229151732","f-20261229151135"],"note":"Sơ vin trọn cả vạt cho rõ eo"},
    {"id":"p3","occ":["work"],"ids":["f-20261229145031","f-20261229152801","f-20261229144124","f-20261229141903","f-20261229151625"],"note":"Blazer để mở, đẩy tay áo lên"},
    {"id":"p4","occ":["work"],"ids":["f-20261229135843","f-20261229152801","f-20261229141903","f-20261229151103"],"note":"Bỏ áo vào váy, kéo phồng nhẹ quanh eo, giày màu da cho chân liền một đường"},
    {"id":"p5","occ":["work"],"ids":["f-20261229150405","f-20261229135756","f-20261229144156","f-20261229151732","f-20261229152848"],"note":"Khoác blazer hờ trên vai"},
    {"id":"p6","occ":["cafe"],"ids":["f-20261229150401","f-20261229140028","f-20261229141835","f-20261229152036","f-20261229140249"],"note":"Áo ôm bỏ trong, quần rộng cạp cao"},
    {"id":"p7","occ":["cafe"],"ids":["f-20261229143325","f-20261229140820","f-20261229143231","f-20261229144915","f-20261229150808"],"note":"Sơ vin gọn, vớ thật thấp cho lộ cổ chân"},
    {"id":"p8","occ":["cafe"],"ids":["f-20261229140229","f-20261229142818","f-20261229144513","f-20261229152036","f-20261229140753"],"note":"Sơ vin gọn, mở 2 nút, xắn tay"},
    {"id":"p9","occ":["date","cafe"],"ids":["f-20261229142958","f-20261229145631","f-20261229150617","f-20261229151732","f-20261229152848"],"note":"Sơ vin, áo jean khoác hờ trên vai"},
    {"id":"p10","occ":["party"],"ids":["f-20261229152123","f-20261229144241","f-20261229141903","f-20261229151135"],"note":"Blazer khoác vai, tóc búi thấp"},
    {"id":"p11","occ":["cafe","travel"],"ids":["f-20261229135920","f-20261229140114","f-20261229141835","f-20261229151702"],"note":"Sơ vin một góc trước, xắn gọn tay áo"},
    {"id":"p12","occ":["work","cafe"],"ids":["f-20261229135928","f-20261229135756","f-20261229141903","f-20261229151625","f-20261229140249"],"note":"Bỏ áo vào váy, đeo thắt lưng ngang eo"},
    {"id":"p13","occ":["cafe"],"ids":["f-20261229142726","f-20261229140004","f-20261229141835","f-20261229152036"],"note":"Sơ vin một góc cho thấy cạp quần"},
    {"id":"p14","occ":["travel","cafe"],"ids":["f-20261229143203","f-20261229140114","f-20261229144513","f-20261229152036"],"note":"Đẩy tay áo lên, gấp gấu áo vào trong cho ngắn ngang cạp"},
    {"id":"p15","occ":["travel"],"ids":["f-20261229143354","f-20261229144849","f-20261229142355","f-tui-bao-tu-den"],"note":"Sơ vin vạt trước cho thấy cạp, xắn gấu quần"},
    {"id":"p16","occ":["cafe","travel","beach"],"ids":["f-20261229143409","f-20261229142818","f-20261229143231","f-20261229151052"],"note":"Sơ vin gọn, đội nón lưỡi trai"},
    {"id":"p17","occ":["cafe"],"ids":["f-20261229143420","f-20261229140820","f-20261229143231","f-tui-bao-tu-den","f-20261229150808"],"note":"Sơ vin gọn, vớ thật thấp"},
    {"id":"p18","occ":["date","party"],"ids":["f-20261229145031","f-20261229151908","f-20261229144342","f-20261229151732","f-20261229151135"],"note":"Blazer khoác hờ, để váy bay tự nhiên"},
    {"id":"p19","occ":["date","cafe"],"ids":["f-20261229145031","f-20261229145655","f-20261229141903","f-tui-tram-den-xich"],"note":"Bỏ áo vào váy cho rõ eo, giày màu da cho chân dài hơn"},
    {"id":"p20","occ":["cafe","date"],"ids":["f-20261229150447","f-20261229140028","f-20261229145233","f-20261229142323","f-tui-tram-den-xich"],"note":"Áo bỏ trong, tay blazer đẩy lên"},
    {"id":"p21","occ":["work"],"ids":["f-20261229152541","f-20261229145357","f-20261229144156","f-20261229142323","f-20261229152848"],"note":"Sơ vin hờ cho lụa chùng nhẹ"},
    {"id":"p22","occ":["cafe"],"ids":["f-20261229152229","f-20261229140004","f-20261229141835","f-20261229151135"],"note":"Sơ vin một góc trước"},
    {"id":"p23","occ":["cafe","travel"],"ids":["f-20261229152327","f-20261229144635","f-20261229141835","f-20261229150808","f-tui-bao-tu-den"],"note":"Kéo gấu hoodie lên ngang eo, vớ thật thấp"},
    {"id":"p24","occ":["cafe","travel"],"ids":["f-20261229152348","f-20261229143847","f-20261229140708","f-20261229150808","f-tui-deo-cheo-xam"],"note":"Kéo gấu hoodie lên ngang eo cho thấy cạp quần, đẩy tay áo lên"},
    {"id":"p25","occ":["cafe"],"ids":["f-20261229152450","f-20261229144626","f-20261229143231","f-tui-deo-cheo-xam","f-20261229150808"],"note":"Bỏ áo vào váy, vớ thật thấp"},
    {"id":"p26","occ":["work"],"ids":["f-20261229152515","f-20261229135756","f-20261229151732","f-20261229151103","f-20261229140304"],"note":"Bỏ áo vào váy, thắt lưng đen làm điểm nhấn"},
    {"id":"p27","occ":["work"],"ids":["f-20261229135843","f-20261229143823","f-20261229141903","f-20261229151103"],"note":"Bỏ áo trong quần cạp cao"},
    {"id":"p28","occ":["party","date"],"ids":["f-20261229153640","f-20261229141903","f-20261229151135","f-20261229140249"],"note":"Thắt lưng ngang chỗ eo nhỏ nhất, thêm hoa tai nhỏ"},
    {"id":"p29","occ":["beach"],"ids":["f-20261229145031","f-20261229135756","f-20261229144720","f-20261229144513","f-20261229140753"],"note":"Đi biển: cardigan mở, nón cói"},
    {"id":"p30","occ":["travel","cafe"],"ids":["f-20261229152450","f-20261229140028","f-20261229150658","f-20261229143236"],"note":"Khoác gió kéo khoá nửa"},
    {"id":"p31","occ":["travel"],"ids":["f-20261229143325","f-20261229144849","f-20261229150741","f-20261229143231","f-20261229151702"],"note":"Khoác gió để mở, sơ vin vạt trước"},
    {"id":"p32","occ":["work","cafe"],"ids":["f-20261229145035","f-20261229140028","f-20261229144455","f-20261229142323","f-20261229151103"],"note":"Bỏ áo trong quần, blazer để mở"},
    {"id":"p33","occ":["beach"],"ids":["f-20261229142958","f-20261229135756","f-20261229144720","f-20261229144513","f-20261229140753"],"note":"Sơ vin hờ, cardigan khoác lỏng"},
    {"id":"p34","occ":["beach"],"ids":["f-20261229135843","f-20261229145655","f-20261229144513","f-20261229140753"],"note":"Bỏ áo vào váy, mở 1 nút, đội nón cói"},
    {"id":"p35","occ":["beach"],"ids":["f-20261229150401","f-20261229135756","f-20261229144513","f-20261229140753"],"note":"Bỏ áo vào cạp, để tà váy bay"},
    {"id":"p36","occ":["beach"],"ids":["f-20261229135843","f-20261229142818","f-20261229141835","f-20261229140753"],"note":"Sơ vin gọn, mở 1 nút, đội nón cói"},
    {"id":"p37","occ":["beach"],"ids":["f-20261229150447","f-20261229151908","f-20261229144720","f-20261229144513","f-20261229140753"],"note":"Cardigan khoác hờ, đội nón cói"},
    {"id":"p38","occ":["cafe"],"ids":["f-20261229140229","f-20261229140028","f-20261229144513","f-20261229152036","f-20261229140249"],"note":"Sơ vin gọn, mở 1 nút, xắn tay"},
    {"id":"p39","occ":["travel"],"ids":["f-20261229150405","f-20261229135756","f-20261229144513","f-20261229152036"],"note":"Bỏ áo vào cạp cho gọn eo"},
    {"id":"p40","occ":["travel","cafe"],"ids":["f-20261229135920","f-20261229135756","f-20261229141835","f-20261229151702"],"note":"Sơ vin một góc trước, áo và túi cùng tông rêu"},
    {"id":"p41","occ":["travel","cafe"],"ids":["f-20261229145031","f-20261229140004","f-20261229150617","f-20261229141835","f-tui-kep-nach-caro-be"],"note":"Áo jean để mở, đẩy tay lên"},
    {"id":"p42","occ":["travel","cafe"],"ids":["f-20261229150401","f-20261229151908","f-20261229143231","f-20261229152036"],"note":"Bỏ áo vào váy, nâu đi hồng cho ngọt vừa đủ"},
    {"id":"p43","occ":["travel"],"ids":["f-20261229135843","f-20261229135756","f-20261229143231","f-20261229152036"],"note":"Bỏ áo vào váy cho rõ eo, mở 1 nút"},
    {"id":"p44","occ":["cafe"],"ids":["f-20261229135928","f-20261229143847","f-20261229143231","f-20261229152036"],"note":"Sơ vin gọn, xắn nhẹ tay áo"},
    {"id":"p45","occ":["cafe","travel"],"ids":["f-20261229135843","f-20261229142818","f-20261229144513","f-20261229151135"],"note":"Sơ vin gọn, mở 1 nút, mang vớ ẩn"},
    {"id":"p46","occ":["cafe","travel"],"ids":["f-20261229150401","f-20261229135756","f-20261229144513","f-20261229152036"],"note":"Bỏ áo vào cạp cho gọn eo"},
    {"id":"p47","occ":["cafe","travel"],"ids":["f-20261229135920","f-20261229140028","f-20261229141835","f-20261229152036","f-20261229140249"],"note":"Sơ vin trước, thắt lưng nâu ăn với túi"},
    {"id":"p48","occ":["cafe","travel"],"ids":["f-20261229135843","f-20261229151908","f-20261229144513","f-tui-kep-nach-caro-be"],"note":"Bỏ áo vào váy, để váy bay tự nhiên"},
    {"id":"p49","occ":["cafe"],"ids":["f-20261229152450","f-20261229140820","f-20261229143231","f-20261229150808","f-20261229151135"],"note":"Sơ vin gọn, viền giày hồng ăn với chữ trên áo"},
    {"id":"p50","occ":["travel","cafe"],"ids":["f-20261229142726","f-20261229144849","f-20261229141835","f-20261229152036"],"note":"Sơ vin vạt trước cho thấy cạp, xắn gấu quần"},
    {"id":"p51","occ":["cafe","travel"],"ids":["f-20261229152327","f-20261229140114","f-20261229141835","f-20261229150808","f-20261229151135"],"note":"Kéo gấu hoodie lên ngang eo, đẩy tay áo lên"},
    {"id":"p52","occ":["party"],"ids":["f-20261229145031","f-20261229145631","f-20261229141903","f-20261229151135"],"note":"Bỏ áo vào váy, thêm hoa tai nhỏ"},
    {"id":"p53","occ":["party","date"],"ids":["f-20261229152541","f-20261229145631","f-20261229144241","f-20261229142323","f-tui-tram-den-xich"],"note":"Blazer khoác hờ trên vai"},
    {"id":"p54","occ":["party"],"ids":["f-20261229153640","f-20261229144156","f-20261229151732","f-20261229152848"],"note":"Blazer khoác vai, mint ăn với túi"},
    {"id":"p55","occ":["work"],"ids":["f-20261229140239","f-quan-tay-xanh-reu","f-20261229144241","f-20261229141903","f-20261229151135"],"note":"Sơ vin gọn, mở 1 nút, blazer để mở"},
    {"id":"p56","occ":["work","cafe"],"ids":["f-20261229145031","f-quan-tay-xanh-reu","f-20261229145233","f-20261229151732","f-tui-kep-nach-caro-be"],"note":"Bỏ áo trong quần, blazer để mở"},
    {"id":"p57","occ":["cafe","work"],"ids":["f-20261229150401","f-quan-tay-xanh-reu","f-20261229144124","f-20261229144513","f-20261229152036"],"note":"Bỏ áo trong quần, blazer để mở, đẩy tay lên"},
    {"id":"p58","occ":["party","date"],"ids":["f-20261229152541","f-quan-tay-xanh-reu","f-20261229144241","f-20261229142323","f-tui-tram-den-xich"],"note":"Sơ vin hờ, blazer khoác vai"},
    {"id":"p59","occ":["cafe"],"ids":["f-20261229140229","f-quan-tay-xanh-reu","f-20261229144513","f-20261229151702"],"note":"Sơ vin gọn, mở 2 nút, xắn tay"},
    {"id":"p60","occ":["cafe","travel"],"ids":["f-20261229145031","f-short-kaki-kem","f-20261229145233","f-20261229141835","f-20261229152036"],"note":"Bỏ áo vào cạp, blazer để mở dài qua hông","keepCoat":true},
    {"id":"p61","occ":["cafe","travel"],"ids":["f-20261229150412","f-short-kaki-kem","f-20261229145233","f-20261229143231","f-tui-kep-nach-caro-be"],"note":"Bỏ áo vào cạp, blazer để mở cho thấy cả dải áo đen","keepCoat":true},
    {"id":"p62","occ":["beach","travel"],"ids":["f-20261229135843","f-20261229135756","f-20261229144513","f-20261229140753"],"note":"Bỏ áo vào váy cho rõ eo, mở 1 nút"},
    {"id":"p63","occ":["cafe","travel"],"ids":["f-20261229152348","f-20261229144626","f-20261229143236","f-tui-deo-cheo-xam"],"note":"Kéo gấu hoodie lên ngang eo, túi đeo chéo"},
    {"id":"p64","occ":["cafe","travel"],"ids":["f-20261229152450","f-20261229151908","f-20261229143231","f-tui-deo-cheo-xam"],"note":"Bỏ áo vào váy, túi đeo chéo"},
    {"id":"p65","occ":["work"],"ids":["f-20261229140229","f-20261229143823","f-20261229141903","f-20261229151135","f-20261229140304"],"note":"Sơ vin gọn, mở 2 nút, ống quần chạm mu giày"},
    {"id":"p66","occ":["work"],"ids":["f-20261229140239","f-20261229152111","f-20261229142323","f-20261229151103","f-20261229140304"],"note":"Sơ vin gọn, xắn tay, thắt lưng chia eo"},
    {"id":"p67","occ":["work","cafe"],"ids":["f-20261229135843","f-20261229152111","f-20261229142323","f-tui-tram-den-xich"],"note":"Bỏ áo vào váy, mở 1 nút"},
    {"id":"p68","occ":["work"],"ids":["f-20261229145427","f-20261229143823","f-20261229141903","f-20261229151135"],"note":"Sơ vin trọn, để màu hồng làm điểm nhấn"},
    {"id":"p69","occ":["work"],"ids":["f-20261229145427","f-20261229145357","f-20261229142323","f-tui-tram-den-xich"],"note":"Sơ vin gọn, giày và túi cùng màu đen"},
    {"id":"p70","occ":["work","cafe"],"ids":["f-20261229145427","f-20261229135756","f-20261229151732","f-20261229151135"],"note":"Bỏ áo vào váy cho rõ eo"},
    {"id":"p71","occ":["work"],"ids":["f-20261229145031","f-20261229143823","f-20261229144241","f-20261229141903","f-20261229151103"],"note":"Bỏ áo trong quần, blazer để mở"},
    {"id":"p72","occ":["work"],"ids":["f-20261229145035","f-20261229145357","f-20261229144342","f-20261229142323","f-20261229151103"],"note":"Bỏ áo trong quần, blazer để mở, đẩy tay lên","keepCoat":true},
    {"id":"p73","occ":["work","party"],"ids":["f-20261229152541","f-20261229143823","f-20261229144156","f-20261229142323","f-20261229152848"],"note":"Bên trong đen liền một dải, blazer để mở"},
    {"id":"p74","occ":["party","date","work"],"ids":["f-20261229150412","f-20261229143823","f-20261229144241","f-20261229141903","f-tui-tram-den-xich"],"note":"Bên trong đen liền một dải, blazer khoác vai","keepCoat":true},
    {"id":"p75","occ":["date","party"],"ids":["f-20261229142958","f-20261229135756","f-20261229144156","f-20261229151732","f-20261229152848"],"note":"Sơ vin, blazer cùng tông khoác hờ"},
    {"id":"p76","occ":["date","cafe"],"ids":["f-20261229142958","f-20261229140028","f-20261229144241","f-20261229141903","f-tui-kep-nach-caro-be"],"note":"Sơ vin, blazer để mở"},
    {"id":"p77","occ":["date","cafe"],"ids":["f-20261229145035","f-20261229151908","f-20261229142323","f-tui-tram-den-xich"],"note":"Bỏ áo vào váy, đen làm dịu màu hồng"},
    {"id":"p78","occ":["date","cafe"],"ids":["f-20261229152515","f-20261229145631","f-20261229142323","f-tui-tram-den-xich"],"note":"Bỏ áo vào váy, mở 1-2 nút cổ"},
    {"id":"p79","occ":["date","cafe"],"ids":["f-20261229140239","f-20261229140028","f-20261229142323","f-tui-tram-den-xich","f-20261229140304"],"note":"Sơ vin gọn, xắn tay, mở 2 nút"},
    {"id":"p80","occ":["cafe","date","travel"],"ids":["f-20261229152123","f-20261229150617","f-20261229141835","f-tui-kep-nach-caro-be"],"note":"Áo jean ngắn khoác mở, xắn tay"},
    {"id":"p81","occ":["cafe","date"],"ids":["f-20261229153640","f-20261229150617","f-20261229144513","f-tui-kep-nach-caro-be"],"note":"Áo jean khoác mở để tạo eo"},
    {"id":"p82","occ":["cafe","date"],"ids":["f-20261229150412","f-20261229140820","f-20261229150617","f-20261229143231","f-tui-tram-den-xich"],"note":"Nguyên cây jean, áo bỏ trong, khoác để mở"},
    {"id":"p83","occ":["cafe","date"],"ids":["f-20261229145031","f-20261229140820","f-20261229145233","f-20261229144513","f-20261229152036"],"note":"Bỏ áo vào váy, blazer để mở"},
    {"id":"p84","occ":["cafe"],"ids":["f-20261229140229","f-20261229140004","f-20261229144513","f-tui-kep-nach-caro-be"],"note":"Sơ vin gọn, mở 2 nút, xắn tay"},
    {"id":"p85","occ":["cafe","travel"],"ids":["f-20261229135843","f-20261229140028","f-20261229141835","f-tui-kep-nach-caro-be"],"note":"Sơ vin gọn, xanh nhạt nối liền trên dưới"},
    {"id":"p86","occ":["cafe"],"ids":["f-20261229145427","f-20261229140028","f-20261229141835","f-tui-kep-nach-caro-be"],"note":"Sơ vin vạt trước, mở nút cổ"},
    {"id":"p87","occ":["cafe"],"ids":["f-20261229152515","f-20261229140028","f-20261229142323","f-tui-tram-den-xich"],"note":"Bỏ áo trong quần, giày cao cho dài chân"},
    {"id":"p88","occ":["cafe"],"ids":["f-20261229152450","f-20261229143823","f-20261229143236","f-20261229151103"],"note":"Sơ vin gọn, sneaker hồng ăn với chữ"},
    {"id":"p89","occ":["cafe","travel"],"ids":["f-20261229152450","f-20261229152111","f-20261229143236","f-tui-deo-cheo-xam"],"note":"Bỏ áo vào váy, kiểu nữ sinh năng động"},
    {"id":"p90","occ":["cafe","travel"],"ids":["f-20261229143420","f-20261229140028","f-20261229143231","f-tui-bao-tu-den"],"note":"Sơ vin vạt trước, túi đeo chéo trước ngực"},
    {"id":"p91","occ":["cafe","travel"],"ids":["f-20261229143409","f-20261229135756","f-20261229144513","f-tui-kep-nach-caro-be"],"note":"Sơ vin gọn, áo vui đi với váy dịu"},
    {"id":"p92","occ":["cafe"],"ids":["f-20261229152229","f-20261229140028","f-20261229141835","f-20261229151135"],"note":"Sơ vin vạt trước"},
    {"id":"p93","occ":["cafe","travel"],"ids":["f-20261229143203","f-20261229140004","f-20261229141835","f-tui-bao-tu-den"],"note":"Gấp gấu áo vào trong cho ngắn ngang cạp, đẩy tay áo lên"},
    {"id":"p94","occ":["cafe","date"],"ids":["f-20261229143203","f-20261229135756","f-20261229144513","f-tui-kep-nach-caro-be"],"note":"Sơ vin gọn cho rõ eo, đẩy tay áo lên"},
    {"id":"p96","occ":["cafe","travel"],"ids":["f-20261229135928","f-20261229140028","f-20261229141835","f-20261229152036","f-20261229140249"],"note":"Sơ vin gọn, thắt lưng ăn với túi"},
    {"id":"p97","occ":["cafe","travel"],"ids":["f-20261229150405","f-20261229140114","f-20261229141835","f-tui-kep-nach-caro-be"],"note":"Bỏ áo trong quần cạp cao"},
    {"id":"p98","occ":["cafe","travel"],"ids":["f-20261229152348","f-20261229140004","f-20261229143231","f-tui-bao-tu-den"],"note":"Kéo gấu hoodie lên ngang eo"},
    {"id":"p99","occ":["travel","cafe"],"ids":["f-20261229145035","f-20261229140004","f-20261229150658","f-20261229143236","f-tui-bao-tu-den"],"note":"Bên trong đen liền một dải, khoác gió để mở","keepCoat":true},
    {"id":"p100","occ":["travel"],"ids":["f-20261229145031","f-20261229140028","f-20261229150741","f-20261229141835","f-tui-kep-nach-caro-be"],"note":"Bỏ áo trong quần, khoác gió để mở"},
    {"id":"p101","occ":["beach","travel"],"ids":["f-20261229150405","f-20261229142818","f-20261229144513","f-20261229140753"],"note":"Bỏ áo vào cạp, đội nón cói"},
    {"id":"p102","occ":["beach","travel"],"ids":["f-20261229152450","f-20261229142818","f-20261229143231","f-20261229140753"],"note":"Sơ vin gọn, đội nón cói"},
    {"id":"p103","occ":["beach"],"ids":["f-20261229152123","f-20261229144720","f-20261229144513","f-20261229140753"],"note":"Cardigan khoác hờ, để tà đầm bay"},
    {"id":"p104","occ":["cafe","travel"],"ids":["f-20261229143203","f-20261229142818","f-20261229144513","f-20261229151135"],"note":"Gấp gấu áo vào trong cho ngắn ngang cạp, mang vớ ẩn, đeo túi cao ngang eo"},
    {"id":"p105","occ":["cafe","date"],"ids":["f-20261229143203","f-20261229140820","f-20261229144513","f-20261229151135"],"note":"Sơ vin trọn, đẩy tay áo lên, mang vớ ẩn"},
    {"id":"p106","occ":["cafe","travel"],"ids":["f-20261229150405","f-20261229140820","f-20261229144513","f-tui-kep-nach-caro-be"],"note":"Bỏ áo vào váy, mang vớ ẩn"},
    {"id":"p107","occ":["cafe","travel"],"ids":["f-20261229135928","f-20261229142818","f-20261229141835","f-20261229152036"],"note":"Sơ vin gọn, mang vớ ẩn, xắn nhẹ tay áo"},
    {"id":"p108","occ":["cafe","travel"],"ids":["f-20261229135843","f-20261229140820","f-20261229141835","f-20261229151135"],"note":"Bỏ áo vào váy, đế dày cho chân dài hơn"},
    {"id":"p109","occ":["cafe","travel"],"ids":["f-20261229152229","f-20261229142818","f-20261229141835","f-20261229151135"],"note":"Sơ vin gọn, áo sáng màu kéo mắt lên trên"},
    {"id":"p110","occ":["cafe","date"],"ids":["f-20261229145427","f-20261229144635","f-20261229143231","f-tui-tram-den-xich"],"note":"Bỏ áo vào váy, mở nút cổ, vớ thật thấp"},
    {"id":"p111","occ":["cafe"],"ids":["f-20261229143203","f-20261229144635","f-20261229143231","f-tui-tram-den-xich"],"note":"Sơ vin trọn cho cạp nằm cao, đẩy tay áo lên"},
    {"id":"p112","occ":["cafe","date"],"ids":["f-20261229143203","f-20261229143823","f-20261229144513","f-20261229151135"],"note":"Sơ vin gọn cho rõ eo, đẩy tay áo lên"},
    {"id":"p113","occ":["cafe","travel"],"ids":["f-20261229135843","f-20261229140004","f-20261229141835","f-20261229151135"],"note":"Sơ vin gọn cả vòng, mở 1 nút"},
    {"id":"p114","occ":["cafe","travel"],"ids":["f-20261229145427","f-20261229140004","f-20261229141835","f-20261229151135"],"note":"Sơ vin gọn, mở nút cổ"},
    {"id":"p115","occ":["work","party"],"ids":["f-20261229145035","f-20261229152801","f-20261229144342","f-20261229141903","f-20261229151135"],"note":"Bên trong đen liền một dải, blazer để mở"},
    {"id":"p116","occ":["work","party","date"],"ids":["f-20261229145035","f-20261229135756","f-20261229144455","f-20261229142323","f-tui-tram-den-xich"],"note":"Bỏ áo vào váy, blazer khoác hờ trên vai"},
    {"id":"p117","occ":["date","cafe"],"ids":["f-20261229152541","f-20261229140028","f-20261229144455","f-20261229142323","f-tui-tram-den-xich"],"note":"Sơ vin gọn, blazer để mở, đẩy tay lên"},
    {"id":"p118","occ":["work"],"ids":["f-20261229150401","f-20261229143823","f-20261229144124","f-20261229141903","f-20261229151625"],"note":"Bỏ áo trong quần, blazer để mở"},
    {"id":"p119","occ":["cafe"],"ids":["f-20261229150401","f-20261229140004","f-20261229144124","f-20261229141835","f-20261229152036"],"note":"Bỏ áo trong quần, đẩy tay blazer lên"},
    {"id":"p120","occ":["party","date","work"],"ids":["f-20261229145035","f-20261229143823","f-20261229144342","f-20261229142323","f-tui-tram-den-xich"],"note":"Bên trong đen liền một dải, blazer để mở"},
    {"id":"p121","occ":["cafe"],"ids":["f-20261229152450","f-20261229143847","f-20261229143236","f-tui-deo-cheo-xam"],"note":"Sơ vin gọn, vớ thật thấp"},
    {"id":"p122","occ":["cafe"],"ids":["f-20261229145427","f-20261229143847","f-20261229143231","f-tui-deo-cheo-xam"],"note":"Sơ vin gọn, mở nút cổ, vớ thật thấp"},
    {"id":"p123","occ":["cafe"],"ids":["f-20261229135843","f-20261229144626","f-20261229143231","f-tui-deo-cheo-xam"],"note":"Bỏ áo vào váy, mở 1 nút, vớ thật thấp"},
    {"id":"p124","occ":["cafe","date"],"ids":["f-20261229145427","f-20261229144626","f-20261229143236","f-tui-deo-cheo-xam"],"note":"Bỏ áo vào váy, mở nút cổ"},
    {"id":"p125","occ":["cafe","travel"],"ids":["f-20261229145031","f-20261229145655","f-20261229150617","f-20261229141835","f-tui-kep-nach-caro-be"],"note":"Bỏ áo vào váy, áo jean khoác mở"},
    {"id":"p126","occ":["cafe","travel"],"ids":["f-20261229150447","f-20261229140004","f-20261229150617","f-20261229142355","f-tui-bao-tu-den"],"note":"Bên trong đen liền một dải, áo jean để mở"},
    {"id":"p127","occ":["cafe","date"],"ids":["f-20261229150447","f-20261229135756","f-20261229150617","f-20261229143231","f-tui-tram-den-xich"],"note":"Bỏ áo vào váy, áo jean khoác mở"},
    {"id":"p128","occ":["cafe","travel"],"ids":["f-20261229145035","f-20261229144635","f-20261229150658","f-20261229143236","f-tui-bao-tu-den"],"note":"Bỏ áo vào váy, khoác gió để mở, vớ thật thấp"},
    {"id":"p129","occ":["travel"],"ids":["f-20261229143325","f-20261229140028","f-20261229150741","f-20261229143231"],"note":"Sơ vin gọn, khoác gió để mở"},
    {"id":"p130","occ":["cafe","travel"],"ids":["f-20261229143325","f-20261229140004","f-20261229143231","f-tui-bao-tu-den"],"note":"Sơ vin gọn, túi đeo chéo trước ngực"},
    {"id":"p131","occ":["cafe","travel"],"ids":["f-20261229142726","f-20261229142818","f-20261229141835","f-20261229151135"],"note":"Sơ vin gọn, túi đeo cao ngang eo"},
    {"id":"p132","occ":["cafe","travel"],"ids":["f-20261229142726","f-20261229140028","f-20261229141835","f-20261229152036"],"note":"Sơ vin gọn cho rõ eo"},
    {"id":"p133","occ":["cafe","travel"],"ids":["f-20261229143354","f-20261229140114","f-20261229143231","f-tui-bao-tu-den"],"note":"Sơ vin gọn, túi đeo chéo trước ngực"},
    {"id":"p134","occ":["cafe","travel"],"ids":["f-20261229143354","f-20261229135756","f-20261229143231","f-tui-tram-den-xich"],"note":"Bỏ áo vào váy, áo vui đi với váy dịu"},
    {"id":"p135","occ":["cafe","travel"],"ids":["f-20261229143409","f-20261229140028","f-20261229141835","f-tui-kep-nach-caro-be"],"note":"Sơ vin gọn cho rõ eo"},
    {"id":"p136","occ":["cafe","travel","beach"],"ids":["f-20261229143420","f-20261229142818","f-20261229143231","f-tui-bao-tu-den"],"note":"Sơ vin gọn, vớ thật thấp"},
    {"id":"p137","occ":["cafe","travel"],"ids":["f-20261229152327","f-20261229140004","f-20261229143231","f-tui-bao-tu-den"],"note":"Kéo gấu hoodie lên ngang eo"},
    {"id":"p138","occ":["work"],"ids":["f-20261229145427","f-20261229152801","f-20261229141903","f-20261229151135"],"note":"Bỏ áo vào váy, kéo phồng nhẹ quanh eo"},
    {"id":"p139","occ":["party","date","work"],"ids":["f-20261229142958","f-20261229152801","f-20261229144156","f-20261229141903","f-20261229152848"],"note":"Sơ vin, blazer dài qua hông để mở"},
    {"id":"p140","occ":["cafe","travel"],"ids":["f-20261229150401","f-short-kaki-kem","f-20261229145233","f-20261229141835","f-20261229152036"],"note":"Bỏ áo vào cạp, blazer để mở dài qua hông","keepCoat":true},
    {"id":"p141","occ":["cafe","travel","beach"],"ids":["f-20261229135843","f-20261229142818","f-20261229140708","f-tui-deo-cheo-xam"],"note":"Sơ vin gọn, mở 1 nút"},
    {"id":"p142","occ":["cafe"],"ids":["f-20261229135920","f-20261229140004","f-20261229141835","f-20261229144915"],"note":"Sơ vin gọn, túi làm điểm nhấn"},
    {"id":"p143","occ":["cafe","travel"],"ids":["f-20261229143409","f-20261229140820","f-20261229143231","f-20261229151052"],"note":"Bỏ áo vào váy, nón ăn màu với áo"},
    {"id":"p144","occ":["party","date"],"ids":["f-20261229152123","f-20261229144342","f-20261229141903","f-20261229151135"],"note":"Blazer khoác vai, thêm hoa tai nhỏ"},
    {"id":"p145","occ":["party","date"],"ids":["f-20261229153640","f-20261229144342","f-20261229141903","f-20261229151135"],"note":"Blazer khoác mở để tạo eo"},
    {"id":"p146","occ":["party","work"],"ids":["f-20261229140229","f-20261229152801","f-20261229141903","f-tui-tram-den-xich"],"note":"Sơ vin gọn, mở 2 nút, xắn tay"},
    {"id":"p147","occ":["party","work"],"ids":["f-20261229140239","f-20261229143823","f-20261229142323","f-tui-tram-den-xich","f-20261229140304"],"note":"Sơ vin gọn, xắn tay, mở 2 nút"},
    {"id":"p148","occ":["work","cafe"],"ids":["f-20261229145035","f-20261229152801","f-so-mi-soc-xanh","f-20261229141903","f-20261229151135"],"note":"Bên trong đen liền một dải, sơ mi mở hết nút, xắn tay","keepCoat":true},
    {"id":"p149","occ":["work"],"ids":["f-20261229145031","f-20261229152801","f-so-mi-soc-xanh","f-20261229141903","f-tui-tram-den-xich"],"note":"Bỏ áo trong váy, sơ mi mở hết nút, xắn tay"},
    {"id":"p150","occ":["cafe"],"ids":["f-20261229145031","f-20261229142818","f-so-mi-soc-xanh","f-20261229144513","f-tui-kep-nach-caro-be"],"note":"Bỏ áo trong quần, sơ mi khoác mở dài qua hông"},
    {"id":"p151","occ":["cafe"],"ids":["f-20261229145031","f-20261229140820","f-so-mi-soc-xanh","f-20261229141835","f-tui-kep-nach-caro-be","f-20261229150808"],"note":"Bỏ áo trong váy, sơ mi mở hết nút, vớ để thật thấp"},
    {"id":"p152","occ":["cafe","date"],"ids":["f-20261229145035","f-20261229144635","f-so-mi-soc-xanh","f-20261229143231","f-tui-tram-den-xich","f-20261229150808"],"note":"Bên trong đen liền một dải, sơ mi mở hết nút, xắn tay","keepCoat":true},
    {"id":"p153","occ":["cafe"],"ids":["f-20261229150447","f-20261229143847","f-so-mi-soc-xanh","f-20261229140708","f-tui-bao-tu-den"],"note":"Bỏ áo trong quần, sơ mi khoác mở, xắn tay"},
    {"id":"p154","occ":["work","cafe"],"ids":["f-20261229145031","f-quan-tay-xanh-reu","f-so-mi-soc-xanh","f-20261229141903","f-20261229151135"],"note":"Bỏ áo trong quần, vạt sơ mi che ngang hông"},
    {"id":"p155","occ":["work"],"ids":["f-20261229140239","f-20261229145357","f-gile-xam","f-20261229142323","f-tui-tram-den-xich"],"note":"Sơ vin gọn, cài nút gile như một bộ vest"},
    {"id":"p156","occ":["cafe","date"],"ids":["f-20261229140229","f-20261229144626","f-gile-xam","f-20261229143231","f-tui-deo-cheo-xam","f-20261229150808"],"note":"Sơ vin gọn, gile cài nút, túi đeo cao ngang eo"},
    {"id":"p157","occ":["cafe"],"ids":["f-20261229152450","f-20261229140004","f-gile-xam","f-20261229143231","f-tui-deo-cheo-xam","f-20261229150808"],"note":"Bỏ áo trong quần, gile để mở"},
    {"id":"p158","occ":["cafe","date"],"ids":["f-20261229150412","f-20261229140028","f-gile-xam","f-20261229142323","f-tui-tram-den-xich"],"note":"Bỏ áo trong quần, gile để mở"},
    {"id":"p159","occ":["date","party"],"ids":["f-dam-den-no","f-20261229141903","f-20261229151135"],"note":"Để đầm xoè tự nhiên, thêm hoa tai nhỏ"},
    {"id":"p160","occ":["party","date"],"ids":["f-dam-den-no","f-20261229142323","f-20261229152848"],"note":"Túi mint làm điểm nhấn, tóc buộc cao"},
    {"id":"p161","occ":["cafe","travel"],"ids":["f-dam-den-no","f-20261229150617","f-20261229141835","f-tui-kep-nach-caro-be","f-20261229150808"],"note":"Áo jean khoác mở, xắn tay"},
    {"id":"p162","occ":["cafe","travel"],"ids":["f-dam-den-no","f-20261229143231","f-tote-bo-gau","f-20261229150808"],"note":"Giày trắng ăn với nơ, túi đeo vai"},
    {"id":"p163","occ":["cafe","date"],"ids":["f-dam-den-no","f-20261229143236","f-tui-deo-cheo-xam","f-20261229150808"],"note":"Giày hồng ăn với viền túi, túi đeo cao ngang eo"},
    {"id":"p164","occ":["cafe","travel"],"ids":["f-20261229135920","f-20261229140028","f-20261229143231","f-tote-bo-gau","f-20261229150808"],"note":"Bỏ áo trong quần, áo xanh ăn với hình bơ"},
    {"id":"p165","occ":["cafe","travel"],"ids":["f-20261229135928","f-20261229135756","f-20261229141835","f-tote-bo-gau","f-20261229150808"],"note":"Bỏ áo trong váy, áo nâu ăn với gấu bông"},
    {"id":"p166","occ":["beach","travel"],"ids":["f-20261229145031","f-20261229142818","f-20261229144513","f-tote-bo-gau","f-20261229140753"],"note":"Sơ vin gọn cho cạp nằm cao"},
    {"id":"p167","occ":["cafe","travel"],"ids":["f-20261229145031","f-20261229144849","f-20261229144513","f-tote-bo-gau"],"note":"Bỏ áo trong quần, quần xanh ăn với hình bơ"},
    {"id":"p168","occ":["cafe"],"ids":["f-20261229135920","f-20261229152801","f-20261229143231","f-tote-bo-gau","f-20261229150808"],"note":"Sơ vin gọn, vớ để thật thấp, áo xanh ăn với hình bơ"},
    {"id":"p169","occ":["cafe"],"ids":["f-20261229145031","f-20261229152801","f-20261229150617","f-20261229141835","f-tui-kep-nach-caro-be","f-20261229150808"],"note":"Bỏ áo trong váy, áo jean khoác mở, vớ để thật thấp"},
    {"id":"p170","occ":["cafe"],"ids":["f-20261229152450","f-20261229152801","f-20261229143236","f-tui-bao-tu-den","f-20261229150808"],"note":"Sơ vin gọn, giày hồng ăn với chữ trên áo, túi đeo chéo cao"},
    {"id":"p171","occ":["cafe"],"ids":["f-20261229143325","f-20261229152801","f-20261229141835","f-tui-kep-nach-caro-be","f-20261229150808"],"note":"Sơ vin gọn, vớ để thật thấp"},
  ];

  // Smart casual: bỏ đồ quá xuề xoà. Trời nóng: bỏ áo dày, áo tay dài.
  const TOO_CASUAL = /hoodie|mickey|donald|xí ngầu|in cô bé|chữ|short|rách|túi hộp|giày lỗ|chạy bộ|lưỡi trai/i;
  const TOO_WARM = /hoodie|tay dài/i;
  const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  // Bộ gốc của một danh sách món, để lấy lại lời dặn cách mặc.
  const lookOf = ids => LOOKS.find(l => sameSet(l.ids, ids)) || null;

  // Chọn một bộ phối sẵn hợp lúc này. Trả null thì app tự ghép theo quy tắc.
  function pickLook(looks, items, log, ctx, today, opts = {}) {
    if (!['free', 'smart'].includes(ctx.dresscode) || ctx.style === 'layer') return null;
    const rand = opts.random || Math.random, seen = opts.seen || new Set(), rejected = opts.rejected || new Set();
    const musts = [].concat(opts.must || []), isMust = i => musts.includes(i);
    const byId = new Map(items.map(i => [i.id, i])), worn = R.lastWornMap(log);
    const list = [];
    for (const look of looks) {
      if (!look.occ.includes(ctx.occasion) || rejected.has(look.id)) continue;
      let its = look.ids.map(id => byId.get(id));
      // Mất áo, quần hoặc giày thì bộ không còn dùng được; mất túi, phụ kiện thì bỏ qua.
      if (look.ids.some((id, k) => !its[k] && k < 2)) continue;
      its = its.filter(Boolean);
      if (!its.some(i => i.cat === 'shoes') || !its.some(i => i.cat === 'bottom')) continue;
      // Món đã chọn không có trong bộ: giày, túi, phụ kiện thì thay vào, còn quần áo thì bỏ qua bộ này.
      const lack = musts.filter(m => !its.includes(m));
      if (lack.some(m => !['shoes', 'bag', 'acc'].includes(m.cat))) continue;
      if (lack.length) {
        its = its.filter(i => !lack.some(m => m.cat === i.cat)).concat(lack);
        const shoe = lack.find(m => m.cat === 'shoes'), socks = its.some(i => i.cat === 'socks');
        if (shoe && (!!shoe.needsSocks !== socks || R.shoeBlocked(shoe, ctx.occasion))) continue;
        if (!R.harmonious(its) || R.ruleWarnings(its, ctx).length) continue;
      }
      if (its.some(i => !isMust(i) && R.tripShirt(i, ctx.occasion))) continue;
      if (its.some(i => !isMust(i) && R.restLeft(i, worn, today) > 0)) continue;
      if (ctx.place === 'hot' && look.keepCoat && !musts.some(i => i.cat === 'coat')) continue; // bộ này bỏ áo khoác thì không còn đẹp
      if (ctx.place === 'hot' && ctx.occasion !== 'beach' && !its.some(R.isStraps)) its = its.filter(i => i.cat !== 'coat' || isMust(i));
      if (ctx.place === 'hot' && its.some(i => !isMust(i) && i.cat === 'top' && TOO_WARM.test(i.name || ''))) continue;
      if (ctx.dresscode === 'smart' && its.some(i => !isMust(i) && i.cat !== 'bag' && TOO_CASUAL.test(i.name || ''))) continue;
      // Phòng máy lạnh thì bộ có áo khoác dễ ra hơn, không bắt buộc.
      const cosy = ctx.place === 'ac' && its.some(i => i.cat === 'coat') ? 4 : 1;
      // Bộ có món lâu chưa mặc thì được ưu tiên.
      const fresh = its.reduce((a, i) => { const d = R.idleDays(i, worn, today); return a + (d === null ? 1 : Math.min(d, R.FORGOTTEN_DAYS) / R.FORGOTTEN_DAYS); }, 0) / its.length;
      list.push({ look, key: look.id + (lack.length ? '~' : ''), swapped: lack.length > 0, items: its, weight: Math.exp(3 * fresh) * cosy });
    }
    if (ctx.place === 'cold') { const warm = list.filter(c => c.items.some(i => i.cat === 'coat' && !R.isThin(i))); if (!warm.length) return null; list.splice(0, list.length, ...warm); }
    if (!list.length) return null;
    let pool = list.filter(c => !seen.has(c.key));
    if (!pool.length) {
      list.forEach(c => seen.delete(c.key));
      if (opts.once) return null; // đã xem hết bộ hợp với món đã chọn, để app tự ghép thêm
      pool = list;
    }
    if (pool.some(c => !c.swapped)) pool = pool.filter(c => !c.swapped);
    let r = rand() * pool.reduce((a, c) => a + c.weight, 0);
    const pick = pool.find(c => (r -= c.weight) < 0) || pool[pool.length - 1];
    seen.add(pick.key);
    return pick.swapped ? { ids: pick.items.map(i => i.id) } : { id: pick.look.id, ids: pick.items.map(i => i.id), note: pick.look.note };
  }

  // Món chưa nằm trong bộ nào (thường là đồ mới): khoảng 1 trên 3 lần gợi ý thì tự ghép quanh nó.
  const MAIN = ['top', 'bottom', 'coat', 'shoes', 'bag'];
  function tryNew(looks, items, log, ctx, today, opts = {}) {
    if (!['free', 'smart'].includes(ctx.dresscode) || ctx.style === 'layer') return null;
    const rand = opts.random || Math.random;
    if (rand() >= 1 / 3) return null;
    const rejected = opts.rejected || new Set(), worn = R.lastWornMap(log);
    const styled = new Set(looks.filter(l => !rejected.has(l.id)).flatMap(l => l.ids));
    const list = items.filter(i => MAIN.includes(i.cat) && i.photo && !styled.has(i.id)
      && R.fitsOccasion(i, ctx.occasion) && R.restLeft(i, worn, today) === 0);
    for (let n = 0; n < 5 && list.length; n++) {
      const must = list.splice(Math.floor(rand() * list.length), 1)[0];
      const r = R.suggest(items, log, ctx, today, { must, seen: opts.seen, random: opts.random });
      // Ghép ra bộ thiếu món hoặc phạm quy tắc thì bỏ, thử món khác.
      if (r.items.includes(must) && !r.missing.length && !R.ruleWarnings(r.items, ctx).length) return { ids: r.items.map(i => i.id), newId: must.id };
    }
    return null;
  }

  const api = { LOOKS, lookOf, pickLook, tryNew };
  if (typeof module !== 'undefined') module.exports = api; else root.Looks = api;
})(this);
