export interface GiftInventoryItem {
  id: string;
  stt: number;
  productName: string;
  image?: string;
  driveUrl?: string;
  driveId?: string;
  stockQty: number;
  category?: string;
  unit?: string;
  minAlertQty?: number;
  icon?: string;
  description?: string;
}

export const INITIAL_GIFT_INVENTORY: GiftInventoryItem[] = [
  {
    id: 'gift-1',
    stt: 1,
    productName: 'Muối ngâm chân thảo dược MENACARE',
    driveUrl: 'https://drive.google.com/open?id=1l_pdQBzvO-cGp00_9sykRYuuWY_hVzFy&usp=drive_fs',
    driveId: '1l_pdQBzvO-cGp00_9sykRYuuWY_hVzFy',
    image: 'https://lh3.googleusercontent.com/d/1l_pdQBzvO-cGp00_9sykRYuuWY_hVzFy',
    stockQty: 705,
    category: 'Chăm Sóc Sức Khỏe',
    unit: 'Hộp',
    minAlertQty: 200,
    icon: '🌿',
    description: 'Muối thảo dược cao cấp MENACARE thư giãn, hỗ trợ lưu thông khí huyết và giảm nhức mỏi chân.'
  },
  {
    id: 'gift-2',
    stt: 2,
    productName: 'BỘ HỘP ĐỰNG THỰC PHẨM',
    driveUrl: 'https://drive.google.com/open?id=1E2STFHQxeClJtBsxh2rf4NWL_ecszO0T&usp=drive_fs',
    driveId: '1E2STFHQxeClJtBsxh2rf4NWL_ecszO0T',
    image: 'https://lh3.googleusercontent.com/d/1E2STFHQxeClJtBsxh2rf4NWL_ecszO0T',
    stockQty: 7025,
    category: 'Gia Dụng Tiện Ích',
    unit: 'Bộ',
    minAlertQty: 1000,
    icon: '🍱',
    description: 'Bộ hộp bảo quản thực phẩm kín khí cao cấp, chất liệu nhựa nguyên sinh an toàn cho sức khỏe.'
  },
  {
    id: 'gift-3',
    stt: 3,
    productName: 'TÚI ĐEO CHÉO',
    driveUrl: 'https://drive.google.com/open?id=12RwKTJZEL8qx_8uTdwzwMOljl8K2j2g2&usp=drive_fs',
    driveId: '12RwKTJZEL8qx_8uTdwzwMOljl8K2j2g2',
    image: 'https://lh3.googleusercontent.com/d/12RwKTJZEL8qx_8uTdwzwMOljl8K2j2g2',
    stockQty: 3151,
    category: 'Thời Trang & Phụ Kiện',
    unit: 'Cái',
    minAlertQty: 500,
    icon: '🎒',
    description: 'Túi đeo chéo thời trang thể thao năng động, chống thấm nước, logo HMB dập nổi cao cấp.'
  },
  {
    id: 'gift-4',
    stt: 4,
    productName: 'QUẠT CẦM TAY',
    driveUrl: 'https://drive.google.com/open?id=11RmCIQdVJoopYGGOFGinQE4Q-CCjo9xB&usp=drive_fs',
    driveId: '11RmCIQdVJoopYGGOFGinQE4Q-CCjo9xB',
    image: 'https://lh3.googleusercontent.com/d/11RmCIQdVJoopYGGOFGinQE4Q-CCjo9xB',
    stockQty: 320,
    category: 'Thiết Bị Điện Tử',
    unit: 'Cái',
    minAlertQty: 100,
    icon: '🌀',
    description: 'Quạt mini cầm tay tích điện cổng sạc Type-C, 3 cấp độ gió êm ái, pin dung lượng cao.'
  },
  {
    id: 'gift-5',
    stt: 5,
    productName: 'CHẬU GẤP GỌN',
    driveUrl: 'https://drive.google.com/open?id=10aTC5j9mExUZoQ3-tv9_mylKNqpCvDJX&usp=drive_fs',
    driveId: '10aTC5j9mExUZoQ3-tv9_mylKNqpCvDJX',
    image: 'https://lh3.googleusercontent.com/d/10aTC5j9mExUZoQ3-tv9_mylKNqpCvDJX',
    stockQty: 194,
    category: 'Gia Dụng Tiện Ích',
    unit: 'Cái',
    minAlertQty: 50,
    icon: '🪣',
    description: 'Chậu gấp gọn đa năng thông minh tiết kiệm diện tích, chất liệu silicon siêu bền chịu nhiệt tốt.'
  },
  {
    id: 'gift-6',
    stt: 6,
    productName: 'BÀN CHẢI ĐÁNH RĂNG',
    driveUrl: 'https://drive.google.com/open?id=1rYPxa0wjOFaFfm8HtnZkdrCNyDDTMsGy&usp=drive_fs',
    driveId: '1rYPxa0wjOFaFfm8HtnZkdrCNyDDTMsGy',
    image: 'https://lh3.googleusercontent.com/d/1rYPxa0wjOFaFfm8HtnZkdrCNyDDTMsGy',
    stockQty: 1741,
    category: 'Vệ Sinh Cá Nhân',
    unit: 'Cây',
    minAlertQty: 300,
    icon: '🪥',
    description: 'Bàn chải đánh răng lông tơ siêu mềm mảnh, bảo vệ nướu và làm sạch mảng bám hiệu quả.'
  }
];

export const GAU_CHANH_DRIVE_ID = '1RzOlw6XmS4RLWKXQNfLnZCH__VakIchu';
export const GAU_CHANH_DRIVE_URL =
  'https://drive.google.com/open?id=1RzOlw6XmS4RLWKXQNfLnZCH__VakIchu&usp=drive_fs';
export const GAU_CHANH_IMAGE = '/assets/aistudio/G_U_CHANH_FERROLIP_176f747a.png';

export const INITIAL_GIFT_INVENTORY_D2: GiftInventoryItem[] = INITIAL_GIFT_INVENTORY.map((item) => {
  if (item.stt === 5) {
    return {
      id: 'gift-d2-5',
      stt: 5,
      productName: 'GẤU CHANH FERROLIP',
      driveUrl: GAU_CHANH_DRIVE_URL,
      driveId: GAU_CHANH_DRIVE_ID,
      image: GAU_CHANH_IMAGE,
      stockQty: 0,
      category: 'Quà Tặng Thương Hiệu',
      unit: 'Con',
      minAlertQty: 50,
      icon: '🍋',
      description:
        'Gấu bông linh vật Gấu Chanh Ferrolip mềm mịn, quà tặng độc quyền nhãn hàng Ferrolip.',
    };
  }
  return {
    ...item,
    id: `gift-d2-${item.stt}`,
  };
});

export const GOOGLE_SHEET_ID = '1hdfNGgckLkdGRah1yGKJ77BIf8w0DyNO';
export const GOOGLE_SHEET_URL = 'https://docs.google.com/spreadsheets/d/1hdfNGgckLkdGRah1yGKJ77BIf8w0DyNO/edit?usp=sharing';
