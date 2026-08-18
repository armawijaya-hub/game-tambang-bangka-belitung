import { DepositSite } from '../types';
import { getLevelInfo } from './playerLevel';

// Simple deterministic PRNG based on string seed (Mulberry32 + string hash)
function cyrb53(str: string, seed = 0) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0, ch; i < str.length; i++) {
    ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

function mulberry32(a: number) {
  return function() {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Master pool of candidate zones across Bangka (40%) and Belitung (60%)
interface ZoneTemplate {
  key: string;
  name: string;
  locationName: string;
  district: string;
  island: 'Bangka' | 'Belitung';
  baseLat: number;
  baseLng: number;
  type: 'Darat' | 'Laut' | 'Aluvial';
  baseGrade: number; // e.g. 74.5
  baseDepth: number; // e.g. 60
  difficulty: 'Mudah' | 'Sedang' | 'Keras' | 'Ekstrem';
  description: string;
  historicalNote: string;
  badge: string;
  minPlayerLevel: number;
  unlockTitle?: string;
}

// Rich pool of authentic Bangka mining regions
const BANGKA_ZONES: ZoneTemplate[] = [
  {
    key: 'pemali_sungailiat',
    name: 'Tambang Timah Primer Pemali',
    locationName: 'Pemali, Sungailiat',
    district: 'Kabupaten Bangka',
    island: 'Bangka',
    baseLat: -1.8655,
    baseLng: 106.0963,
    type: 'Darat',
    baseGrade: 75.6,
    baseDepth: 75,
    difficulty: 'Keras',
    description: 'Situs penambangan urat kuarsa kasiterit primer terbesar di Bangka dengan batuan granit masif berkadar sangat tinggi.',
    historicalNote: 'Beroperasi sejak abad ke-19 dan menjadi salah satu tambang timah tertua dan terdalam di Indonesia.',
    badge: 'Urat Primer Granit',
    minPlayerLevel: 6,
    unlockTitle: 'Ahli Geologi Tambang',
  },
  {
    key: 'tempilang_offshore',
    name: 'Penambangan Laut Tempilang',
    locationName: 'Perairan Tempilang',
    district: 'Bangka Barat',
    island: 'Bangka',
    baseLat: -2.0833,
    baseLng: 105.6833,
    type: 'Laut',
    baseGrade: 72.4,
    baseDepth: 45,
    difficulty: 'Sedang',
    description: 'Deposit timah lepas pantai (offshore) dengan sedimen laut dangkal hasil erosi lembah purba Selat Bangka.',
    historicalNote: 'Dikelola armada Kapal Isap Produksi modern untuk menjangkau lapisan kaksa laut.',
    badge: 'Deposit Laut (Offshore)',
    minPlayerLevel: 3,
    unlockTitle: 'Penambang Terampil',
  },
  {
    key: 'koba_air_bara',
    name: 'Tambang Aluvial Air Bara',
    locationName: 'Koba, Air Bara',
    district: 'Bangka Tengah',
    island: 'Bangka',
    baseLat: -2.4833,
    baseLng: 106.2833,
    type: 'Aluvial',
    baseGrade: 73.8,
    baseDepth: 55,
    difficulty: 'Mudah',
    description: 'Hamparan deposit aluvial darat berpasir kuarsa dengan butiran kasiterit hitam (SnO2) mudah didulang.',
    historicalNote: 'Kawasan legendaris eks penambangan aluvial darat dengan rembesan timah sekunder.',
    badge: 'Mudah Di-Bor',
    minPlayerLevel: 1,
    unlockTitle: 'Penambang Pemula',
  },
  {
    key: 'muntok_tanjung_kalian',
    name: 'Deposit Timah Pesisir Muntok',
    locationName: 'Tanjung Kalian, Muntok',
    district: 'Bangka Barat',
    island: 'Bangka',
    baseLat: -2.0667,
    baseLng: 105.1667,
    type: 'Aluvial',
    baseGrade: 72.8,
    baseDepth: 50,
    difficulty: 'Sedang',
    description: 'Situs historis di ujung barat Pulau Bangka dekat Selat Bangka, kaya akan lapisan pasir timah aluvial.',
    historicalNote: 'Muntok merupakan pintu gerbang peleburan timah pertama dan pelabuhan ekspor logam timah Bangka.',
    badge: 'Situs Historis',
    minPlayerLevel: 4,
    unlockTitle: 'Operator Bor Mahir',
  },
  {
    key: 'toboali_batu_perahu',
    name: 'Tambang Timah Granit Toboali',
    locationName: 'Batu Perahu, Toboali',
    district: 'Bangka Selatan',
    island: 'Bangka',
    baseLat: -3.0167,
    baseLng: 106.4500,
    type: 'Darat',
    baseGrade: 74.5,
    baseDepth: 80,
    difficulty: 'Keras',
    description: 'Formasi batuan granit tua dengan jepitan urat kasiterit hidrotermal dalam kedalaman lebih dari 75 meter.',
    historicalNote: 'Kawasan selatan Bangka dengan resistensi batuan keras yang menguji ketahanan mata bor.',
    badge: 'Granit Dalam',
    minPlayerLevel: 6,
    unlockTitle: 'Ahli Geologi Tambang',
  },
  {
    key: 'belinyu_teluk_kelabat',
    name: 'Deposit Muara Teluk Kelabat',
    locationName: 'Penyusuk, Belinyu',
    district: 'Bangka Utara',
    island: 'Bangka',
    baseLat: -1.6333,
    baseLng: 105.7833,
    type: 'Laut',
    baseGrade: 73.2,
    baseDepth: 40,
    difficulty: 'Sedang',
    description: 'Teluk purba di utara Bangka tempat pertemuan aliran sungai kaya mineral timah dengan perairan laut.',
    historicalNote: 'Kawasan cadangan timah laut dangkal terlindung dari ombak besar Laut Natuna.',
    badge: 'Muara Purba',
    minPlayerLevel: 3,
    unlockTitle: 'Penambang Terampil',
  },
  {
    key: 'pangkalpinang_tuatunu',
    name: 'Tambang Aluvial Tuatunu',
    locationName: 'Tuatunu, Pangkalpinang',
    district: 'Kota Pangkalpinang',
    island: 'Bangka',
    baseLat: -2.1333,
    baseLng: 106.1167,
    type: 'Aluvial',
    baseGrade: 71.9,
    baseDepth: 35,
    difficulty: 'Mudah',
    description: 'Lapisan tanah lempung berpasir dengan sebaran butiran timah permukaan hasil pelapukan batuan granit.',
    historicalNote: 'Sentra penambangan rakyat dan penelitian geologi timah alluvial Bangka.',
    badge: 'Aluvial Dangkal',
    minPlayerLevel: 1,
    unlockTitle: 'Penambang Pemula',
  },
  {
    key: 'lepar_pongok_islands',
    name: 'Deposit Maritim Lepar Pongok',
    locationName: 'Kepulauan Pongok',
    district: 'Bangka Selatan',
    island: 'Bangka',
    baseLat: -2.9667,
    baseLng: 107.0333,
    type: 'Laut',
    baseGrade: 74.0,
    baseDepth: 48,
    difficulty: 'Sedang',
    description: 'Gugusan pulau timur Bangka dengan perangkap sedimen dasar laut yang kaya akan konsentrasi kasiterit.',
    historicalNote: 'Jalur penghubung pelayaran tambang timah antara Bangka dan Belitung.',
    badge: 'Offshore Kepulauan',
    minPlayerLevel: 4,
    unlockTitle: 'Operator Bor Mahir',
  },
  {
    key: 'matras_sungailiat',
    name: 'Tambang Pesisir Matras',
    locationName: 'Pantai Matras, Sungailiat',
    district: 'Kabupaten Bangka',
    island: 'Bangka',
    baseLat: -1.8167,
    baseLng: 106.1333,
    type: 'Darat',
    baseGrade: 75.1,
    baseDepth: 65,
    difficulty: 'Keras',
    description: 'Hamparan granit pesisir timur Bangka dengan lapisan timah primer di bawah batu monolit raksasa.',
    historicalNote: 'Titik konsesi tambang timah darat legendaris dengan kadar kemurnian Sn konsisten tinggi.',
    badge: 'Pesisir Granit',
    minPlayerLevel: 5,
    unlockTitle: 'Operator Bor Senior',
  },
  {
    key: 'lubuk_besar_tengah',
    name: 'Deposit Aluvial Lubuk Besar',
    locationName: 'Lubuk Besar, Koba',
    district: 'Bangka Tengah',
    island: 'Bangka',
    baseLat: -2.6167,
    baseLng: 106.6500,
    type: 'Aluvial',
    baseGrade: 72.6,
    baseDepth: 52,
    difficulty: 'Mudah',
    description: 'Lembah sungai purba yang luas dengan lapisan kaksa kasiterit tebal di atas bedrock lempung.',
    historicalNote: 'Kawasan cadangan aluvial darat potensial di pesisir tenggara Bangka.',
    badge: 'Lembah Aluvial',
    minPlayerLevel: 2,
    unlockTitle: 'Penambang Muda',
  },
  {
    key: 'parittiga_jebus',
    name: 'Tambang Granit Jebus Parittiga',
    locationName: 'Parittiga, Jebus',
    district: 'Bangka Barat',
    island: 'Bangka',
    baseLat: -1.7833,
    baseLng: 105.4167,
    type: 'Darat',
    baseGrade: 74.8,
    baseDepth: 70,
    difficulty: 'Keras',
    description: 'Batuan granit metamorfik dengan rekahan urat timah pegmatit berkonsentrasi tinggi.',
    historicalNote: 'Sentra pertambangan timah barat laut Bangka sejak awal abad ke-20.',
    badge: 'Urat Pegmatit',
    minPlayerLevel: 5,
    unlockTitle: 'Operator Bor Senior',
  },
  {
    key: 'sadai_port_tambang',
    name: 'Kawasan Industri Tambang Sadai',
    locationName: 'Sadai, Toboali',
    district: 'Bangka Selatan',
    island: 'Bangka',
    baseLat: -3.0000,
    baseLng: 106.7333,
    type: 'Aluvial',
    baseGrade: 73.0,
    baseDepth: 42,
    difficulty: 'Mudah',
    description: 'Lahan aluvial pesisir dekat pelabuhan ekspor Sadai dengan potensi endapan timah sekunder berbutir halus.',
    historicalNote: 'Titik logistik strategis pengapalan konsentrat timah ke smelter Bangka Belitung.',
    badge: 'Aluvial Pesisir',
    minPlayerLevel: 2,
    unlockTitle: 'Penambang Muda',
  }
];

// Rich pool of authentic Belitung mining regions (60% proportion)
const BELITUNG_ZONES: ZoneTemplate[] = [
  {
    key: 'samak_manggar',
    name: 'Bukit Samak Timah Reserve',
    locationName: 'Manggar, Belitung Timur',
    district: 'Belitung Timur',
    island: 'Belitung',
    baseLat: -2.8833,
    baseLng: 108.2833,
    type: 'Darat',
    baseGrade: 76.5,
    baseDepth: 70,
    difficulty: 'Ekstrem',
    description: 'Kota 1001 Kopi Manggar dengan urat kasiterit kadar 76.5% Sn tertanam kuat dalam batuan granit keras.',
    historicalNote: 'Pusat kejayaan pertambangan NV Gemeenschappelijke Mijnbouwmaatschappij Billiton (GMB).',
    badge: 'Super Grade Belitung',
    minPlayerLevel: 7,
    unlockTitle: 'Kapitan Tambang',
  },
  {
    key: 'nam_salu_openpit',
    name: 'Open Pit Kawah Nam Salu',
    locationName: 'Kelapa Kampit, Beltim',
    district: 'Belitung Timur',
    island: 'Belitung',
    baseLat: -2.7000,
    baseLng: 108.0667,
    type: 'Darat',
    baseGrade: 77.2,
    baseDepth: 90,
    difficulty: 'Ekstrem',
    description: 'Kawah tambang timah terbuka terdalam di Asia Tenggara dengan formasi batuan sedimen berurat kasiterit pekat.',
    historicalNote: 'Situs tambang timah bawah tanah legendaris terkemuka yang dioperasikan para insinyur Belanda.',
    badge: 'Kawah Legendaris',
    minPlayerLevel: 8,
    unlockTitle: 'Maestro Bor Nusantara',
  },
  {
    key: 'sijuk_aluvial',
    name: 'Deposit Aluvial Pesisir Sijuk',
    locationName: 'Sijuk, Tanjung Pandan',
    district: 'Belitung Barat',
    island: 'Belitung',
    baseLat: -2.6167,
    baseLng: 107.7500,
    type: 'Aluvial',
    baseGrade: 71.5,
    baseDepth: 38,
    difficulty: 'Mudah',
    description: 'Lapisan pasir silika putih dan timah aluvial ringan di dekat pantai eksotis utara Pulau Belitung.',
    historicalNote: 'Zona deposit pasir kasiterit halus yang sangat cocok untuk operasi bor pemula.',
    badge: 'Mudah Di-Bor',
    minPlayerLevel: 1,
    unlockTitle: 'Penambang Pemula',
  },
  {
    key: 'tanjung_kelayang_sea',
    name: 'Deposit Laut Tanjung Kelayang',
    locationName: 'Perairan Kelayang, Sijuk',
    district: 'Belitung Barat',
    island: 'Belitung',
    baseLat: -2.5500,
    baseLng: 107.6833,
    type: 'Laut',
    baseGrade: 73.5,
    baseDepth: 42,
    difficulty: 'Sedang',
    description: 'Dasar laut dangkal berpasir di sekitar pulau batu granit Belitung dengan perangkap kasiterit tebal.',
    historicalNote: 'Deposit aluvial laut terlindung dengan kualitas timah kadar ekspor tinggi.',
    badge: 'Deposit Laut Geopark',
    minPlayerLevel: 3,
    unlockTitle: 'Penambang Terampil',
  },
  {
    key: 'gantung_lenggang',
    name: 'Tambang Aluvial Sungai Lenggang',
    locationName: 'Gantung, Belitung Timur',
    district: 'Belitung Timur',
    island: 'Belitung',
    baseLat: -2.9667,
    baseLng: 108.1500,
    type: 'Aluvial',
    baseGrade: 74.2,
    baseDepth: 48,
    difficulty: 'Mudah',
    description: 'Kawasan Sungai Lenggang dan Bendungan Pice yang terkenal dengan lapisan pasir kasiterit sekunder melimpah.',
    historicalNote: 'Kawasan latar cerita Laskar Pelangi tempat aktivitas mendulang timah rakyat bersejarah.',
    badge: 'Aluvial Lenggang',
    minPlayerLevel: 2,
    unlockTitle: 'Penambang Muda',
  },
  {
    key: 'membalong_teluk_gembira',
    name: 'Tambang Pesisir Teluk Membalong',
    locationName: 'Membalong, Belitung Selatan',
    district: 'Belitung Selatan',
    island: 'Belitung',
    baseLat: -3.1000,
    baseLng: 107.7833,
    type: 'Darat',
    baseGrade: 75.0,
    baseDepth: 65,
    difficulty: 'Keras',
    description: 'Batuan granit pantai selatan Belitung dengan urat timah kasiterit di bawah formasi batu karang purba.',
    historicalNote: 'Kawasan pertambangan selatan Belitung dengan cadangan kasiterit masif.',
    badge: 'Granit Pesisir Selatan',
    minPlayerLevel: 5,
    unlockTitle: 'Operator Bor Senior',
  },
  {
    key: 'badau_kacang_butor',
    name: 'Deposit Urat Granit Badau',
    locationName: 'Badau, Ibul',
    district: 'Belitung Barat',
    island: 'Belitung',
    baseLat: -2.7833,
    baseLng: 107.8000,
    type: 'Darat',
    baseGrade: 75.8,
    baseDepth: 72,
    difficulty: 'Keras',
    description: 'Perbukitan granit tengah Belitung dengan jepitan urat hidrotermal berbutir kasiterit kristalin murni.',
    historicalNote: 'Sentra penambangan darat pedalaman Belitung dengan struktur batuan sangat stabil.',
    badge: 'Kristal Kasiterit',
    minPlayerLevel: 6,
    unlockTitle: 'Ahli Geologi Tambang',
  },
  {
    key: 'selat_nasik_island',
    name: 'Tambang Maritim Selat Nasik',
    locationName: 'Pulau Mendanau, Selat Nasik',
    district: 'Belitung Barat',
    island: 'Belitung',
    baseLat: -2.8667,
    baseLng: 107.4167,
    type: 'Laut',
    baseGrade: 74.6,
    baseDepth: 50,
    difficulty: 'Sedang',
    description: 'Cekungan laut dalam antara Pulau Belitung dan Pulau Mendanau yang menampung sedimen timah purba.',
    historicalNote: 'Kawasan tambang kepulauan terluar Belitung dengan kualitas butir timah hitam pekat.',
    badge: 'Maritim Kepulauan',
    minPlayerLevel: 4,
    unlockTitle: 'Operator Bor Mahir',
  },
  {
    key: 'burung_mandi_damar',
    name: 'Tambang Pesisir Burung Mandi',
    locationName: 'Damar, Belitung Timur',
    district: 'Belitung Timur',
    island: 'Belitung',
    baseLat: -2.7500,
    baseLng: 108.2667,
    type: 'Aluvial',
    baseGrade: 73.1,
    baseDepth: 44,
    difficulty: 'Mudah',
    description: 'Dataran aluvial pantai timur dengan pasir kuarsa halus dan lapisan kaksa timah mudah ditembus bor.',
    historicalNote: 'Lokasi bersejarah pengolahan mineral ikutan timah seperti zirkon dan monasit.',
    badge: 'Aluvial Pesisir Timur',
    minPlayerLevel: 2,
    unlockTitle: 'Penambang Muda',
  },
  {
    key: 'dendang_balok',
    name: 'Deposit Kerajaan Purba Balok',
    locationName: 'Balok, Dendang',
    district: 'Belitung Timur',
    island: 'Belitung',
    baseLat: -3.0500,
    baseLng: 107.9833,
    type: 'Aluvial',
    baseGrade: 73.9,
    baseDepth: 52,
    difficulty: 'Mudah',
    description: 'Lembah sungai purba Balok dengan sebaran bijih timah aluvial di dekat situs kerajaan tertua Belitung.',
    historicalNote: 'Pusat perdagangan timah dan rempah nusantara sejak era Kerajaan Balok abad ke-17.',
    badge: 'Situs Bersejarah Balok',
    minPlayerLevel: 2,
    unlockTitle: 'Penambang Muda',
  },
  {
    key: 'tanjung_tinggi_granite',
    name: 'Deposit Granit Tanjung Tinggi',
    locationName: 'Tanjung Tinggi, Sijuk',
    district: 'Belitung Barat',
    island: 'Belitung',
    baseLat: -2.5833,
    baseLng: 107.7167,
    type: 'Darat',
    baseGrade: 76.2,
    baseDepth: 68,
    difficulty: 'Ekstrem',
    description: 'Struktur batuan granit batolit berusia ratusan juta tahun dengan jebakan urat kasiterit primer ultra padat.',
    historicalNote: 'Monumen geopark dunia dengan batuan granit terkeras yang membutuhkan mata bor intan PDC.',
    badge: 'Batolit Granit Terkeras',
    minPlayerLevel: 7,
    unlockTitle: 'Kapitan Tambang',
  },
  {
    key: 'aik_rayak_tpandan',
    name: 'Tambang Aluvial Aik Rayak',
    locationName: 'Aik Rayak, Tanjung Pandan',
    district: 'Belitung Barat',
    island: 'Belitung',
    baseLat: -2.7333,
    baseLng: 107.6500,
    type: 'Aluvial',
    baseGrade: 72.2,
    baseDepth: 36,
    difficulty: 'Mudah',
    description: 'Cekungan lembah aluvial dekat ibukota Tanjung Pandan dengan cadangan timah pasir mudah diekstrak.',
    historicalNote: 'Sentra pendulangan timah masyarakat sekitar Tanjung Pandan sejak era kemerdekaan.',
    badge: 'Lembah Aluvial',
    minPlayerLevel: 1,
    unlockTitle: 'Penambang Pemula',
  },
  {
    key: 'senyubuk_kampit',
    name: 'Urat Urat Timah Senyubuk',
    locationName: 'Senyubuk, Kelapa Kampit',
    district: 'Belitung Timur',
    island: 'Belitung',
    baseLat: -2.6667,
    baseLng: 108.1000,
    type: 'Darat',
    baseGrade: 76.8,
    baseDepth: 82,
    difficulty: 'Ekstrem',
    description: 'Formasi batuan keras Kelapa Kampit dengan percabangan urat timah kasiterit bergradien hidrotermal tinggi.',
    historicalNote: 'Salah satu urat bijih timah paling bernilai dengan kadar Sn melampaui rata-rata dunia.',
    badge: 'Urat Hidrotermal',
    minPlayerLevel: 8,
    unlockTitle: 'Maestro Bor Nusantara',
  },
  {
    key: 'batu_penyu_gantung',
    name: 'Tambang Aluvial Batu Penyu',
    locationName: 'Batu Penyu, Gantung',
    district: 'Belitung Timur',
    island: 'Belitung',
    baseLat: -2.9167,
    baseLng: 108.2000,
    type: 'Aluvial',
    baseGrade: 73.4,
    baseDepth: 46,
    difficulty: 'Sedang',
    description: 'Endapan aluvial dataran banjir dengan butiran kasiterit hitam mengkilat di antara kerikil kuarsa.',
    historicalNote: 'Lokasi operasi pompa semprot tradisional dan penambangan terencana Beltim.',
    badge: 'Aluvial Dataran',
    minPlayerLevel: 4,
    unlockTitle: 'Operator Bor Mahir',
  },
  {
    key: 'simpang_rusa_membalong',
    name: 'Deposit Granit Simpang Rusa',
    locationName: 'Simpang Rusa, Membalong',
    district: 'Belitung Selatan',
    island: 'Belitung',
    baseLat: -3.0167,
    baseLng: 107.7167,
    type: 'Darat',
    baseGrade: 74.9,
    baseDepth: 62,
    difficulty: 'Keras',
    description: 'Hamparan granit darat di jalur selatan Belitung dengan lapisan kasiterit tebal di kedalaman 60m+.',
    historicalNote: 'Sentra eksplorasi timah baru di koridor selatan Pulau Belitung.',
    badge: 'Granit Darat Selatan',
    minPlayerLevel: 5,
    unlockTitle: 'Operator Bor Senior',
  },
  {
    key: 'buding_kampit_sea',
    name: 'Perairan Teluk Buding Offshore',
    locationName: 'Teluk Buding, Kelapa Kampit',
    district: 'Belitung Timur',
    island: 'Belitung',
    baseLat: -2.5833,
    baseLng: 108.0167,
    type: 'Laut',
    baseGrade: 74.1,
    baseDepth: 45,
    difficulty: 'Sedang',
    description: 'Teluk utara Belitung Timur dengan endapan timah laut aluvial yang terperangkap dalam sedimen pasir karang.',
    historicalNote: 'Lokasi eksplorasi laut modern dengan ponton hisap produksi berkapasitas tinggi.',
    badge: 'Offshore Teluk Utara',
    minPlayerLevel: 3,
    unlockTitle: 'Penambang Terampil',
  },
  {
    key: 'cerucuk_badau_valley',
    name: 'Lembah Pasir Kasiterit Cerucuk',
    locationName: 'Cerucuk, Badau',
    district: 'Belitung Barat',
    island: 'Belitung',
    baseLat: -2.8167,
    baseLng: 107.7167,
    type: 'Aluvial',
    baseGrade: 72.9,
    baseDepth: 40,
    difficulty: 'Mudah',
    description: 'Lembah sungai berpasir lempung dengan butiran kasiterit terdistribusi merata di lapisan kaksa bawah.',
    historicalNote: 'Kawasan pertanian dan pertambangan timah aluvial terintegrasi.',
    badge: 'Lembah Kasiterit',
    minPlayerLevel: 1,
    unlockTitle: 'Penambang Pemula',
  },
  {
    key: 'suak_gual_mendanau',
    name: 'Deposit Karang Suak Gual',
    locationName: 'Suak Gual, Selat Nasik',
    district: 'Belitung Barat',
    island: 'Belitung',
    baseLat: -2.9167,
    baseLng: 107.3833,
    type: 'Laut',
    baseGrade: 75.3,
    baseDepth: 55,
    difficulty: 'Sedang',
    description: 'Perairan selat berarus jernih dengan konsentrasi endapan timah laut berkualitas tinggi.',
    historicalNote: 'Desa nelayan dan maritim tertua dengan kekayaan timah dasar laut Selat Gaspar.',
    badge: 'Timah Selat Gaspar',
    minPlayerLevel: 4,
    unlockTitle: 'Operator Bor Mahir',
  }
];

// Helper to get today's date string (YYYY-MM-DD)
export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Global Economic Constants
export const DAILY_ECONOMICS = {
  ASSUMED_PLAYERS_COUNT: 100, // 100 pemain aktif per hari
  MAX_DAILY_REWARD_PER_USER: 25, // Maksimal 25 TIMAH per hari per dompet (reguler)
  TOTAL_DAILY_VOLUME_POOL: 2500, // Total 2,500 TIMAH per hari (reguler)
  BELITUNG_RATIO_PERCENT: 60, // 60% Belitung
  BANGKA_RATIO_PERCENT: 40, // 40% Bangka
  BELITUNG_VOLUME_POOL: 1500, // 1,500 TIMAH untuk Belitung
  BANGKA_VOLUME_POOL: 1000, // 1,000 TIMAH untuk Bangka
  TOTAL_SITES_PER_DAY: 30, // Total 30 titik deposit reguler per hari
  BELITUNG_SITES_COUNT: 18, // 18 titik Belitung (60%)
  BANGKA_SITES_COUNT: 12, // 12 titik Bangka (40%)
  // Bonus Deposit Economics (10 Titik Baru: 6 Belitung, 4 Bangka, Maks 1,000 TIMAH/hari)
  TOTAL_BONUS_SITES_PER_DAY: 10,
  BONUS_BELITUNG_SITES_COUNT: 6,
  BONUS_BANGKA_SITES_COUNT: 4,
  MAX_BONUS_DAILY_VOLUME_POOL: 1000, // Jumlah timah total 10 titik bonus TIDAK BOLEH melebihi 1,000 TIMAH/hari
  BONUS_GEOFENCE_RADIUS_METERS: 50, // Radius GPS wajib < 50 meter untuk menambang
};

/**
 * Haversine formula to compute exact distance in meters between two GPS coordinates
 */
export function calculateDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // Earth radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// 6 Authentic Bonus Deposit Zones in Belitung (Kedalaman dangkal 10-18m, kadar Sn tinggi, terbuka untuk semua level)
export const BONUS_BELITUNG_ZONES: ZoneTemplate[] = [
  {
    key: 'bonus_belitung_batu_berlayar',
    name: '🎁 Harta Karun Granit Batu Berlayar',
    locationName: 'Perairan Batu Berlayar, Sijuk',
    district: 'Belitung Barat',
    island: 'Belitung',
    baseLat: -2.5620,
    baseLng: 107.6740,
    type: 'Laut',
    baseGrade: 82.4,
    baseDepth: 12,
    difficulty: 'Mudah',
    description: 'Kantong timah laut dangkal ultra-kaya di sela formasi batu granit ikonik Batu Berlayar. Wajib GPS radius <50m.',
    historicalNote: 'Endapan kasiterit alami hasil desintegrasi batolit purba yang terperangkap di dasar laut dangkal berpasir putih.',
    badge: '🎁 Bonus Geofence • Dangkal 12m',
    minPlayerLevel: 1,
    unlockTitle: 'Semua Level (Deposit Bonus)',
  },
  {
    key: 'bonus_belitung_burung_mandi',
    name: '🎁 Deposit Emas Kasiterit Burung Mandi',
    locationName: 'Pantai Burung Mandi, Damar',
    district: 'Belitung Timur',
    island: 'Belitung',
    baseLat: -2.7650,
    baseLng: 108.2430,
    type: 'Aluvial',
    baseGrade: 81.5,
    baseDepth: 14,
    difficulty: 'Mudah',
    description: 'Hamparan deposit aluvial dangkal dengan butiran kasiterit hitam murni berkadar sangat tinggi. Radius GPS <50m.',
    historicalNote: 'Kawasan pesisir timur yang legendaris dengan cadangan timah permukaan yang sangat melimpah.',
    badge: '🎁 Bonus Geofence • Dangkal 14m',
    minPlayerLevel: 1,
    unlockTitle: 'Semua Level (Deposit Bonus)',
  },
  {
    key: 'bonus_belitung_sungai_manggar',
    name: '🎁 Kantong Timah Purba Muara Manggar',
    locationName: 'Muara Sungai Manggar, Manggar',
    district: 'Belitung Timur',
    island: 'Belitung',
    baseLat: -2.8910,
    baseLng: 108.3050,
    type: 'Aluvial',
    baseGrade: 83.2,
    baseDepth: 11,
    difficulty: 'Mudah',
    description: 'Sedimen aluvial muara Sungai Manggar berumur ribuan tahun dengan konsentrasi kasiterit luar biasa.',
    historicalNote: 'Muara sungai bersejarah di Kota 1001 Kopi yang menjadi pusat endapan mineral timah terkayakan.',
    badge: '🎁 Bonus Geofence • Dangkal 11m',
    minPlayerLevel: 1,
    unlockTitle: 'Semua Level (Deposit Bonus)',
  },
  {
    key: 'bonus_belitung_bukit_berahu',
    name: '🎁 Lembah Keramat Bukit Berahu',
    locationName: 'Tanjung Binga, Sijuk',
    district: 'Belitung Barat',
    island: 'Belitung',
    baseLat: -2.5930,
    baseLng: 107.6520,
    type: 'Darat',
    baseGrade: 80.8,
    baseDepth: 16,
    difficulty: 'Sedang',
    description: 'Kantong bijih timah darat dangkal di lereng bukit dengan lapisan tanah gembur berbutir SnO2 padat.',
    historicalNote: 'Area perbukitan granit pesisir yang menyimpan lapisan kaksa timah permukaan yang jarang tersentuh.',
    badge: '🎁 Bonus Geofence • Dangkal 16m',
    minPlayerLevel: 1,
    unlockTitle: 'Semua Level (Deposit Bonus)',
  },
  {
    key: 'bonus_belitung_teluk_gembira',
    name: '🎁 Laguna Kasiterit Membalong Selatan',
    locationName: 'Teluk Gembira, Membalong',
    district: 'Belitung Selatan',
    island: 'Belitung',
    baseLat: -3.0780,
    baseLng: 107.8240,
    type: 'Laut',
    baseGrade: 79.8,
    baseDepth: 15,
    difficulty: 'Mudah',
    description: 'Laguna laut dangkal berair tenang dengan lapisan pasir timah hitam tebal di kedalaman belasan meter.',
    historicalNote: 'Zona pesisir eksotis di selatan Belitung dengan formasi perangkap sedimen timah alami.',
    badge: '🎁 Bonus Geofence • Dangkal 15m',
    minPlayerLevel: 1,
    unlockTitle: 'Semua Level (Deposit Bonus)',
  },
  {
    key: 'bonus_belitung_kaolin_murai',
    name: '🎁 Saku Aluvial Danau Murai Air Raya',
    locationName: 'Air Raya, Tanjung Pandan',
    district: 'Belitung Barat',
    island: 'Belitung',
    baseLat: -2.7480,
    baseLng: 107.6710,
    type: 'Aluvial',
    baseGrade: 83.8,
    baseDepth: 10,
    difficulty: 'Mudah',
    description: 'Cekungan aluvial dangkal dengan tanah liat kaolin putih yang menyelimuti timah butir murni.',
    historicalNote: 'Lokasi tambang rakyat historis berjarak dekat dari pusat kota dengan deposit sangat dangkal.',
    badge: '🎁 Bonus Geofence • Dangkal 10m',
    minPlayerLevel: 1,
    unlockTitle: 'Semua Level (Deposit Bonus)',
  },
];

// 4 Authentic Bonus Deposit Zones in Bangka (Kedalaman dangkal 10-18m, kadar Sn tinggi, terbuka untuk semua level)
export const BONUS_BANGKA_ZONES: ZoneTemplate[] = [
  {
    key: 'bonus_bangka_pantai_matras',
    name: '🎁 Harta Karun Pesisir Pantai Matras',
    locationName: 'Pantai Matras, Sungailiat',
    district: 'Kabupaten Bangka',
    island: 'Bangka',
    baseLat: -1.8210,
    baseLng: 106.1420,
    type: 'Aluvial',
    baseGrade: 82.1,
    baseDepth: 13,
    difficulty: 'Mudah',
    description: 'Deposit aluvial pasir timah dangkal di sepanjang garis pantai legendaris Matras. Wajib GPS radius <50m.',
    historicalNote: 'Pantai terpanjang di Bangka yang menyimpan endapan mineral kasiterit sekunder berlimpah.',
    badge: '🎁 Bonus Geofence • Dangkal 13m',
    minPlayerLevel: 1,
    unlockTitle: 'Semua Level (Deposit Bonus)',
  },
  {
    key: 'bonus_bangka_teluk_kelabat',
    name: '🎁 Cekungan Emas Hitam Teluk Kelabat',
    locationName: 'Penyusuk, Belinyu',
    district: 'Bangka Utara',
    island: 'Bangka',
    baseLat: -1.5890,
    baseLng: 105.8120,
    type: 'Laut',
    baseGrade: 83.5,
    baseDepth: 14,
    difficulty: 'Mudah',
    description: 'Muara teluk terlindung dengan akumulasi sedimen timah kadar super tinggi pada lapisan dasar dangkal.',
    historicalNote: 'Teluk perairan utara Bangka yang kaya akan jalur erosi sungai purba pembawa kasiterit.',
    badge: '🎁 Bonus Geofence • Dangkal 14m',
    minPlayerLevel: 1,
    unlockTitle: 'Semua Level (Deposit Bonus)',
  },
  {
    key: 'bonus_bangka_tanjung_ru',
    name: '🎁 Deposit Dangkal Tanjung Ru Bakit',
    locationName: 'Bakit, Parittiga',
    district: 'Bangka Barat',
    island: 'Bangka',
    baseLat: -1.6980,
    baseLng: 105.6230,
    type: 'Aluvial',
    baseGrade: 80.6,
    baseDepth: 12,
    difficulty: 'Mudah',
    description: 'Dataran pesisir barat Bangka dengan lapisan tanah lunak tipis dan kantong timah sangat tebal.',
    historicalNote: 'Kawasan sentra timah bersejarah di Parittiga dengan akses geologi dangkal yang ramah bor pemula.',
    badge: '🎁 Bonus Geofence • Dangkal 12m',
    minPlayerLevel: 1,
    unlockTitle: 'Semua Level (Deposit Bonus)',
  },
  {
    key: 'bonus_bangka_sungai_selan',
    name: '🎁 Lembah Kaksa Emas Sungai Selan',
    locationName: 'Sungai Selan, Koba',
    district: 'Bangka Tengah',
    island: 'Bangka',
    baseLat: -2.3920,
    baseLng: 105.9910,
    type: 'Aluvial',
    baseGrade: 81.9,
    baseDepth: 15,
    difficulty: 'Mudah',
    description: 'Lembah sungai purba yang kaya akan butiran kasiterit hitam murni berkonsentrasi tinggi.',
    historicalNote: 'Sentra perdagangan dan penambangan timah aluvial darat di koridor tengah Pulau Bangka.',
    badge: '🎁 Bonus Geofence • Dangkal 15m',
    minPlayerLevel: 1,
    unlockTitle: 'Semua Level (Deposit Bonus)',
  },
];

/**
 * Procedural Bonus Deposit Generator (10 Titik: 6 Belitung & 4 Bangka)
 * - Accessible by any player level (minPlayerLevel = 1)
 * - Requires player GPS device radius < 50 meters to mine
 * - Shallow depth (10-18m) for fast and satisfying drilling
 * - Rich Sn grade (79% - 84% Sn)
 * - Total allocation across all 10 bonus sites is STRICTLY capped at <= 1,000 TIMAH / day
 * - Resets every 24 hours based on date string (YYYY-MM-DD)
 */
export function getDailyBonusDepositSites(customDate?: string): DepositSite[] {
  const dateStr = customDate || getTodayDateString();
  const seedNum = cyrb53(`bonus-seed-${dateStr}`);
  const rand = mulberry32(seedNum);

  // 1. Generate 6 Belitung Bonus Sites (Target total ~ 600 TIMAH)
  const belitungBonusSites: DepositSite[] = [];
  const belitungBaseAllocations = [105, 100, 110, 95, 95, 100]; // Sum = 605
  
  for (let i = 0; i < BONUS_BELITUNG_ZONES.length; i++) {
    const tmpl = BONUS_BELITUNG_ZONES[i];
    // Gentle jitter for daily natural placement (+/- 0.008 deg ~ 800m)
    const latJitter = (rand() - 0.5) * 0.012;
    const lngJitter = (rand() - 0.5) * 0.012;
    
    // Shallow depth (10 - 18 meters)
    const depthJitter = Math.round((rand() - 0.5) * 4);
    const depthTarget = Math.max(9, Math.min(20, tmpl.baseDepth + depthJitter));

    // High Sn Grade (79% - 84%)
    const gradeJitter = (rand() - 0.5) * 1.2;
    const tinGradeVal = (tmpl.baseGrade + gradeJitter).toFixed(1);

    // Large estimated reserve
    const reserveTons = Math.round(75000 + rand() * 50000);
    const allocation = belitungBaseAllocations[i] || 100;

    belitungBonusSites.push({
      id: `bonus-belitung-${i + 1}-${dateStr}`,
      name: tmpl.name,
      locationName: tmpl.locationName,
      district: tmpl.district,
      island: 'Belitung',
      lat: Number((tmpl.baseLat + latJitter).toFixed(4)),
      lng: Number((tmpl.baseLng + lngJitter).toFixed(4)),
      type: tmpl.type,
      tinGrade: `${tinGradeVal}% Sn`,
      depthTargetMeters: depthTarget,
      estimatedReserveTons: reserveTons,
      dailyAllocationTokens: allocation,
      soilDifficulty: tmpl.difficulty,
      description: tmpl.description,
      historicalNote: tmpl.historicalNote,
      badge: `🎁 BONUS Belitung • Radius <50m • ${depthTarget}m`,
      daySeed: dateStr,
      minPlayerLevel: 1,
      unlockTitle: 'Semua Level (Deposit Bonus)',
      isBonus: true,
      radiusMetersRequired: DAILY_ECONOMICS.BONUS_GEOFENCE_RADIUS_METERS, // 50m
      bonusLabel: 'Deposit Bonus Geofence',
    });
  }

  // 2. Generate 4 Bangka Bonus Sites (Target total ~ 395 TIMAH)
  const bangkaBonusSites: DepositSite[] = [];
  const bangkaBaseAllocations = [100, 105, 95, 95]; // Sum = 395

  for (let i = 0; i < BONUS_BANGKA_ZONES.length; i++) {
    const tmpl = BONUS_BANGKA_ZONES[i];
    const latJitter = (rand() - 0.5) * 0.012;
    const lngJitter = (rand() - 0.5) * 0.012;
    const depthJitter = Math.round((rand() - 0.5) * 4);
    const depthTarget = Math.max(9, Math.min(20, tmpl.baseDepth + depthJitter));
    const gradeJitter = (rand() - 0.5) * 1.2;
    const tinGradeVal = (tmpl.baseGrade + gradeJitter).toFixed(1);
    const reserveTons = Math.round(70000 + rand() * 45000);
    const allocation = bangkaBaseAllocations[i] || 100;

    bangkaBonusSites.push({
      id: `bonus-bangka-${i + 1}-${dateStr}`,
      name: tmpl.name,
      locationName: tmpl.locationName,
      district: tmpl.district,
      island: 'Bangka',
      lat: Number((tmpl.baseLat + latJitter).toFixed(4)),
      lng: Number((tmpl.baseLng + lngJitter).toFixed(4)),
      type: tmpl.type,
      tinGrade: `${tinGradeVal}% Sn`,
      depthTargetMeters: depthTarget,
      estimatedReserveTons: reserveTons,
      dailyAllocationTokens: allocation,
      soilDifficulty: tmpl.difficulty,
      description: tmpl.description,
      historicalNote: tmpl.historicalNote,
      badge: `🎁 BONUS Bangka • Radius <50m • ${depthTarget}m`,
      daySeed: dateStr,
      minPlayerLevel: 1,
      unlockTitle: 'Semua Level (Deposit Bonus)',
      isBonus: true,
      radiusMetersRequired: DAILY_ECONOMICS.BONUS_GEOFENCE_RADIUS_METERS, // 50m
      bonusLabel: 'Deposit Bonus Geofence',
    });
  }

  // Verify total sum does not exceed 1000 TIMAH
  const allBonusSites = [...belitungBonusSites, ...bangkaBonusSites];
  const totalBonusTokens = allBonusSites.reduce((sum, s) => sum + s.dailyAllocationTokens, 0);
  if (totalBonusTokens > DAILY_ECONOMICS.MAX_BONUS_DAILY_VOLUME_POOL) {
    // Normalization scale factor if needed
    const scale = DAILY_ECONOMICS.MAX_BONUS_DAILY_VOLUME_POOL / totalBonusTokens;
    allBonusSites.forEach(s => {
      s.dailyAllocationTokens = Math.floor(s.dailyAllocationTokens * scale);
    });
  }

  return allBonusSites;
}

/**
 * Procedural Daily Deposit Generator (Combines 30 Regular Sites + 10 Bonus Sites = 40 Total Sites)
 * - Resets every 24 hours based on date string (YYYY-MM-DD)
 * - Regular: 18 Belitung (60%) + 12 Bangka (40%) = 30 sites (2,500 TIMAH pool)
 * - Bonus: 6 Belitung + 4 Bangka = 10 sites (<= 1,000 TIMAH pool, shallow depth, GPS < 50m required)
 */
export function getDailyBangkaBelitungDeposits(customDate?: string): DepositSite[] {
  const dateStr = customDate || getTodayDateString();
  const seedNum = cyrb53(dateStr);
  const rand = mulberry32(seedNum);

  // 1. Generate 12 Regular Bangka sites (40%)
  const bangkaSites: DepositSite[] = [];
  const bangkaTemplates = [...BANGKA_ZONES];
  // Deterministic shuffle
  for (let i = bangkaTemplates.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [bangkaTemplates[i], bangkaTemplates[j]] = [bangkaTemplates[j], bangkaTemplates[i]];
  }

  // Target Bangka total tokens = 1000 TIMAH across 12 sites (~83 TIMAH avg)
  for (let i = 0; i < DAILY_ECONOMICS.BANGKA_SITES_COUNT; i++) {
    const tmpl = bangkaTemplates[i % bangkaTemplates.length];
    // Geo jitter (+/- 0.015 deg ~ 1.5 km)
    const latJitter = (rand() - 0.5) * 0.025;
    const lngJitter = (rand() - 0.5) * 0.025;
    
    // Depth jitter (+/- 5m)
    const depthJitter = Math.round((rand() - 0.5) * 10);
    const depthTarget = Math.max(30, tmpl.baseDepth + depthJitter);

    // Grade jitter (+/- 0.8%)
    const gradeJitter = (rand() - 0.5) * 1.6;
    const tinGradeVal = (tmpl.baseGrade + gradeJitter).toFixed(1);

    // Reserve tons
    const reserveTons = Math.round(50000 + rand() * 95000);

    // Calculate balanced daily token allocation
    const weight = tmpl.difficulty === 'Mudah' ? 1.0 : tmpl.difficulty === 'Sedang' ? 1.25 : tmpl.difficulty === 'Keras' ? 1.6 : 2.0;
    const baseAllocation = Math.round((60 + rand() * 45) * (weight / 1.3));

    const reqLevel = tmpl.minPlayerLevel || 1;
    const levelTier = getLevelInfo(reqLevel);

    bangkaSites.push({
      id: `daily-bangka-${i + 1}-${dateStr}`,
      name: `${tmpl.name} (Sektor ${String.fromCharCode(65 + (i % 8))})`,
      locationName: tmpl.locationName,
      district: tmpl.district,
      island: 'Bangka',
      lat: Number((tmpl.baseLat + latJitter).toFixed(4)),
      lng: Number((tmpl.baseLng + lngJitter).toFixed(4)),
      type: tmpl.type,
      tinGrade: `${tinGradeVal}% Sn`,
      depthTargetMeters: depthTarget,
      estimatedReserveTons: reserveTons,
      dailyAllocationTokens: baseAllocation,
      soilDifficulty: tmpl.difficulty,
      description: tmpl.description,
      historicalNote: tmpl.historicalNote,
      badge: `${tmpl.badge} • Bangka 40%`,
      daySeed: dateStr,
      minPlayerLevel: reqLevel,
      unlockTitle: tmpl.unlockTitle || levelTier.title,
      isBonus: false,
    });
  }

  // 2. Generate 18 Regular Belitung sites (60%)
  const belitungSites: DepositSite[] = [];
  const belitungTemplates = [...BELITUNG_ZONES];
  // Deterministic shuffle
  for (let i = belitungTemplates.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [belitungTemplates[i], belitungTemplates[j]] = [belitungTemplates[j], belitungTemplates[i]];
  }

  // Target Belitung total tokens = 1500 TIMAH across 18 sites (~83 TIMAH avg)
  for (let i = 0; i < DAILY_ECONOMICS.BELITUNG_SITES_COUNT; i++) {
    const tmpl = belitungTemplates[i % belitungTemplates.length];
    const latJitter = (rand() - 0.5) * 0.025;
    const lngJitter = (rand() - 0.5) * 0.025;
    const depthJitter = Math.round((rand() - 0.5) * 10);
    const depthTarget = Math.max(30, tmpl.baseDepth + depthJitter);
    const gradeJitter = (rand() - 0.5) * 1.6;
    const tinGradeVal = (tmpl.baseGrade + gradeJitter).toFixed(1);
    const reserveTons = Math.round(55000 + rand() * 110000);

    const weight = tmpl.difficulty === 'Mudah' ? 1.0 : tmpl.difficulty === 'Sedang' ? 1.25 : tmpl.difficulty === 'Keras' ? 1.6 : 2.0;
    const baseAllocation = Math.round((60 + rand() * 45) * (weight / 1.3));

    const reqLevel = tmpl.minPlayerLevel || 1;
    const levelTier = getLevelInfo(reqLevel);

    belitungSites.push({
      id: `daily-belitung-${i + 1}-${dateStr}`,
      name: `${tmpl.name} (Sektor ${String.fromCharCode(65 + (i % 8))})`,
      locationName: tmpl.locationName,
      district: tmpl.district,
      island: 'Belitung',
      lat: Number((tmpl.baseLat + latJitter).toFixed(4)),
      lng: Number((tmpl.baseLng + lngJitter).toFixed(4)),
      type: tmpl.type,
      tinGrade: `${tinGradeVal}% Sn`,
      depthTargetMeters: depthTarget,
      estimatedReserveTons: reserveTons,
      dailyAllocationTokens: baseAllocation,
      soilDifficulty: tmpl.difficulty,
      description: tmpl.description,
      historicalNote: tmpl.historicalNote,
      badge: `${tmpl.badge} • Belitung 60%`,
      daySeed: dateStr,
      minPlayerLevel: reqLevel,
      unlockTitle: tmpl.unlockTitle || levelTier.title,
      isBonus: false,
    });
  }

  // 3. Generate 10 Bonus Sites (6 Belitung + 4 Bangka, total <= 1000 TIMAH, shallow depth, minPlayerLevel = 1)
  const bonusSites = getDailyBonusDepositSites(dateStr);

  // Return combined list: 10 Bonus Sites first + 18 Belitung + 12 Bangka = 40 Total Sites
  return [...bonusSites, ...belitungSites, ...bangkaSites];
}

// Default initial export (30 regular + 10 bonus = 40 sites)
export const BANGKA_BELITUNG_DEPOSITS: DepositSite[] = getDailyBangkaBelitungDeposits();
