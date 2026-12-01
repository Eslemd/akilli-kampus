import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';

const ANAHTAR = 'kampus_bildirimleri';
const DURUMLAR = ['Beklemede', 'İşlemde', 'Çözüldü'];
let sonYazma = Promise.resolve();

// Kaydetme, silme ve güncelleme aynı listeyi sırayla değiştirir.
function siraylaYaz(islem) {
  const yazma = sonYazma.then(islem);
  sonYazma = yazma.catch(() => {});
  return yazma;
}

function listeyiKaydet(liste) {
  return AsyncStorage.setItem(ANAHTAR, JSON.stringify(liste));
}

// Tüm bildirimleri getir
export async function bildirimleriGetir() {
  const veri = await AsyncStorage.getItem(ANAHTAR);

  return veri ? JSON.parse(veri) : [];
}

// Yeni bildirim kaydet
export async function bildirimKaydet(bildirim) {
  return siraylaYaz(async () => {
    const liste = await bildirimleriGetir();
    await listeyiKaydet([bildirim, ...liste]);
  });
}

// ID değerine göre bildirim getir
export async function bildirimGetir(id) {
  const liste = await bildirimleriGetir();

  return liste.find(item => item.id === id);
}

// Bildirim sil
export async function bildirimSil(id) {
  return siraylaYaz(async () => {
    const liste = await bildirimleriGetir();
    const silinecek = liste.find(item => item.id === id);
    if (!silinecek) return;

    await listeyiKaydet(liste.filter(item => item.id !== id));
    await fotografSil(silinecek.fotograf);
  });
}

export async function bildirimDurumunuGuncelle(id, durum) {
  if (!DURUMLAR.includes(durum)) {
    throw new Error('Geçersiz bildirim durumu.');
  }

  return siraylaYaz(async () => {
    const liste = await bildirimleriGetir();
    const bildirim = liste.find(item => item.id === id);
    if (!bildirim || bildirim.durum === durum) return bildirim;

    const guncelBildirim = { ...bildirim, durum };
    await listeyiKaydet(liste.map(item => (item.id === id ? guncelBildirim : item)));
    return guncelBildirim;
  });
}

export async function fotografSil(uri) {
  if (!uri) return;

  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch (hata) {
    console.log('Fotoğraf silinemedi:', hata);
  }
}

// Fotoğrafı kalıcı klasöre kopyala
export async function fotografKaydet(uri, id) {
  if (!FileSystem.documentDirectory) {
    throw new Error('Kalıcı dosya klasörüne erişilemedi.');
  }

  const klasor =
    FileSystem.documentDirectory + 'bildirimler/';

  await FileSystem.makeDirectoryAsync(
    klasor,
    { intermediates: true }
  );

  const uzanti =
    uri.split('?')[0].match(/\.[a-zA-Z0-9]+$/)?.[0]
    || '.jpg';

  const yeniYol = klasor + id + uzanti;

  try {
    await FileSystem.copyAsync({ from: uri, to: yeniYol });
  } catch (hata) {
    await fotografSil(yeniYol);
    throw hata;
  }

  return yeniYol;
}
