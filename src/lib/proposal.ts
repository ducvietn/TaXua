import type { Language } from './content';

// Public-facing facts from Group 6's proposal. Targets and partnerships are proposed, not achieved.
export const proposal: Record<Language, {
 peopleLabel: string; peopleTitle: string; peopleIntro: string; people: [string, string][];
 weatherLabel: string; weatherTitle: string; weatherIntro: string; weather: [string, string][];
 offerLabel: string; offerTitle: string; offerIntro: string; offers: [string, string][];
 priceTitle: string; priceNotes: string[]; request: string;
}> = {
 vi: {
  peopleLabel: 'Con người trong hành trình', peopleTitle: 'Học cùng người giữ nghề.',
  peopleIntro: 'Đề án hướng đến khách quốc tế nói tiếng Anh, đặc biệt nhóm 25–40 tuổi có ba ngày từ Hà Nội và muốn dành thời gian cho văn hoá, nghề thủ công. Khách Việt và các nhóm riêng cũng có thể gửi yêu cầu.',
  people: [
   ['Gia đình nghệ nhân H’Mông', 'Dự kiến đồng hành với cùng một gia đình trong cả ba ngày: tìm hiểu cách họ học nghề, ý nghĩa hoa văn, mối liên hệ giữa núi rừng và nguyên liệu, cùng những khó khăn khi truyền nghề. Đối tác và hồ sơ nghệ nhân sẽ được công bố sau khi có xác nhận và đồng ý của gia đình.'],
   ['Phiên dịch và hướng dẫn', 'Dự kiến có phiên dịch H’Mông–Việt và Việt–Anh, cùng hướng dẫn viên nói tiếng Anh để bạn hỏi trực tiếp trong lúc làm. Nhân sự sẽ được xác nhận cho từng chuyến.'],
   ['Tham gia với sự tôn trọng', 'Đây là sinh hoạt và nghề trong gia đình, không phải một buổi biểu diễn. Hãy xin phép trước khi chụp ảnh hoặc ghi âm, làm theo hướng dẫn khi dùng sáp nóng và chàm, và chỉ thu hái nguyên liệu khi người địa phương cho phép.']
  ],
  weatherLabel: 'Phương án dự phòng theo đề án', weatherTitle: 'Mỗi mức mưa, một cách đi.',
  weatherIntro: 'Theo dõi dự báo trước chuyến đi, kiểm tra lại tối hôm trước và sáng khởi hành; thông báo sớm khi có nguy cơ thời tiết xấu. Ngắm mây là lựa chọn thêm, không phải cam kết của chuyến đi.',
  weather: [
   ['Mưa nhẹ', 'Dự kiến chuẩn bị áo mưa, gậy đi bộ, túi chống nước và giày chống trượt. Rút ngắn tuyến, tránh đoạn dốc hoặc trơn; quan sát thiên nhiên ở nơi có mái che khi an toàn. Các workshop văn hoá tiếp tục.'],
   ['Mưa lớn', 'Thay đi bộ và khám phá rừng bằng vẽ minh hoạ thực vật, thưởng trà truyền thống và hoạt động thủ công trong nhà. Buổi bình minh chuyển thành trà Shan Tuyết và nghe chuyện bên bếp.'],
   ['Thời tiết nguy hiểm', 'Theo dõi dự báo từ 3–5 ngày trước. Nếu đơn vị tổ chức huỷ vì điều kiện không an toàn, đề án quy định đổi lịch miễn phí hoặc hoàn 100% tiền cọc. Điều khoản thực tế phải được xác nhận trước khi thu tiền.']
  ],
  offerLabel: 'Chọn cách bạn muốn tham gia', offerTitle: 'Một hành trình, nhiều lời hẹn.',
  offerIntro: 'Các hình thức dưới đây nằm trong đề án; lịch, quy mô và giá được trao đổi trước khi xác nhận. Công cụ đặt tour demo cho phép thử gói nâng cấp, dịch vụ bổ sung và ưu đãi tự động; chưa có giao dịch thật.',
  offers: [
   ['Hành trình 3 ngày 2 đêm', 'Gói cốt lõi từ Hà Nội: nguyên liệu, tập dệt, vẽ sáp ong, nhuộm chàm và hoàn thiện một mẫu vải cá nhân. Túi, khăn hoặc bìa sách được chọn theo thời gian và khả năng hoàn thiện.'],
   ['Nhóm riêng và workshop mở rộng', 'Dành cho cặp đôi, gia đình hoặc nhóm bạn muốn lịch linh hoạt, workshop riêng, thêm thời gian trò chuyện hay sản phẩm cá nhân hoá. Phần mở rộng được báo giá riêng.'],
   ['Nhóm học tập và tổ chức', 'Có thể đề xuất hành trình cho sinh viên, trường đại học, nhóm nghiên cứu và tổ chức quan tâm đến sinh thái, thủ công và văn hoá H’Mông. Nội dung và đối tác chuyên môn cần được thống nhất trước.']
  ],
  priceTitle: 'Phạm vi giá dự kiến',
  priceNotes: [
   '7.100.000đ/người là mức giá ước tính của đề án, chưa phải báo giá cho một ngày khởi hành cụ thể.',
   'Dự kiến gồm xe riêng khứ hồi Hà Nội, hai đêm homestay phòng ở chung, các bữa ăn theo lịch, workshop và nguyên vật liệu, phí nghệ nhân/chủ nhà, hướng dẫn và phiên dịch.',
   'Tắm lá, ngâm chân thảo dược, trà Shan Tuyết, phí cộng đồng và bảo hiểm du lịch nằm trong dự toán. Phạm vi bảo hiểm và dịch vụ thực tế cần xác nhận bằng báo giá; trải nghiệm bổ sung ngoài lịch được tính riêng.',
   'Bản demo áp dụng 6.500.000đ/người khi đặt trước ít nhất 30 ngày hoặc từ 4 khách. Có mã FRIEND5 giảm 5% và RETURN10 giảm 10% tiền tour sau ưu đãi. Thanh toán hoàn toàn giả lập; không thu tiền hoặc giữ chỗ thật.'
  ], request: 'Trao đổi về chuyến đi'
 },
 en: {
  peopleLabel: 'The people behind the journey', peopleTitle: 'Learn with the craft keepers.',
  peopleIntro: 'Designed primarily for English-speaking international travellers, particularly ages 25–40, with three days from Hanoi and an interest in culture and craft. Vietnamese guests and private groups can also enquire.',
  people: [
   ['A Hmong artisan family', 'The plan is to spend all three days with the same family: hear how they learned their craft, what motifs mean, how mountain materials shape their work and the challenges of passing skills on. Partners and artisan profiles will be published after confirmation and the family’s consent.'],
   ['Interpretation and guidance', 'The proposal includes Hmong–Vietnamese and Vietnamese–English interpretation and an English-speaking guide, so you can ask questions as you work. Staffing must be confirmed for each departure.'],
   ['Participate with care', 'These are family traditions and everyday lives. Ask before taking photographs or recording, follow instructions around hot wax and indigo, and collect plants only with local permission.']
  ],
  weatherLabel: 'The proposed weather plan', weatherTitle: 'A plan for each kind of rain.',
  weatherIntro: 'Check forecasts before the trip, again the evening before and on departure morning; notify guests promptly of weather risks. Cloud watching is optional and cannot be guaranteed.',
  weather: [
   ['Light rain', 'The plan provides for raincoats, trekking poles, waterproof bags and non-slip footwear. Shorten the route, avoid steep or slippery sections and observe nature from shelter where safe. Cultural workshops continue.'],
   ['Heavy rain', 'Replace walks and forest exploration with indoor botanical illustration, traditional tea and craft activities. The sunrise outing becomes Shan Tuyết tea and fireside storytelling.'],
   ['Severe weather', 'Monitor forecasts 3–5 days ahead. If the operator cancels because conditions are unsafe, the proposal offers free rescheduling or a 100% deposit refund. Final terms must be confirmed before any payment.']
  ],
  offerLabel: 'Choose how to join', offerTitle: 'Make room for your kind of journey.',
  offerIntro: 'These formats are proposed; dates, group sizes and prices need confirmation. The demo booking planner lets you try upgrades, extras and automatic discounts; no real transactions take place.',
  offers: [
   ['The three-day, two-night journey', 'The core itinerary from Hanoi: explore materials, try weaving, draw beeswax motifs, dye with indigo and finish a personal textile sample. A pouch, scarf or book cover depends on the time and feasible finish.'],
   ['Private groups and extended workshops', 'For couples, families and friends seeking flexible dates, private workshops, longer conversations or customised keepsakes. Extensions are quoted separately.'],
   ['Educational and organisational groups', 'Request an itinerary for students, universities, research groups and organisations interested in ecology, craft and Hmong culture. Activities and specialist partners must be agreed in advance.']
  ],
  priceTitle: 'What the indicative price covers',
  priceNotes: [
   'VND 7,100,000 per person is a proposal estimate, not a confirmed quote for a departure.',
   'Planned inclusions are private return transport from Hanoi, two homestay nights in shared rooms, scheduled meals, workshops and materials, artisan/host fees, guidance and interpretation.',
   'Herbal baths, foot soaks, Shan Tuyết tea, community fees and travel insurance are budgeted. Insurance coverage and actual services need confirmation in the quote; experiences beyond the itinerary cost extra.',
   'The demo applies VND 6,500,000/person for booking at least 30 days ahead or groups of 4+. FRIEND5 takes 5% and RETURN10 takes 10% off the discounted tour subtotal. Payment is fully simulated; no money is collected and no real place is reserved.'
  ], request: 'Discuss your journey'
 }
};
