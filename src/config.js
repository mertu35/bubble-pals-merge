// Sabit ayarlar: ekran, fizik ve oyun kuralları

export const W = 400, H = 660;                 // mantıksal ekran (dikey)
export const FULL_W = 372;                     // tam genişlikte kap
export const HOVER_Y = 118;                    // bırakılacak hayvanın bekleme yüksekliği
export const G = 1500;                         // yerçekimi
export const SUBSTEPS = 8;                     // kare başına fizik alt adımı
export const FENCE_R = 7;                      // çitin yarı kalınlığı
export const DROP_GAP = 0.9;                  // iki bırakış arası en az süre (peş peşe yağdırmayı keser)
export const PERFECT = 1;                      // tam isabette geri gelen atış hakkı
export const LOW_MOVES = 3;                    // bu kadar hak kalınca uyarı sesi
export const COMBO_TIME = 1.2;                 // bu süre içinde gelen birleşmeler kombo sayılır
export const HINT_AFTER = 4;                   // bu kadar saniye beklenirse ipucu çıkar (ilk dünyada)
export const HINT_LATE = 8;                    // sonraki dünyalarda ipucu daha geç: oyuncu kendi bulsun
export const HELP_STEP = 0.15, HELP_MAX = 3;   // aynı bölümde her kayıpta +%15 atış hakkı, en çok 3 kez
export const DANGER_TIME = 2.8;                // çizgi üstünde bu kadar kalırsa kap doldu sayılır

// Hayvan boyutları tüm dünyalarda aynı (zorluk dengesi bozulmasın)
export const SIZES = [18, 24, 31, 39, 47, 56, 65, 75, 86, 98, 112];
// Birleşme notaları (seviyeye göre)
export const NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093];

// Yıldız eşikleri (kalan hak oranı): bunun altına düşünce 3. ve 2. yıldız kaybedilir.
// Hem hak çubuğundaki göstergede hem kazanınca verilen yıldızda aynı değerler kullanılır.
export const STAR_AT = [0.3, 0.12];
// Kalan hak oranını çubuktaki x konumuna çevirir
export const starX = (ratio) => 17 + (W - 34) * ratio;

export const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
export const STICKER_TIME = 1.5;                   // "Yeni!" çıkartmasının süresi (sn)
