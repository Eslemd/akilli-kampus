import { useRef, useState } from 'react';

import {
  View,
  Text,
  TextInput,
  Image,
  ScrollView,
  Pressable,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';

import { useRouter } from 'expo-router';

import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';

import Buton from '../components/Buton';

import {
  fotografKaydet,
  fotografSil,
  bildirimKaydet,
} from '../utils/storage';

const KATEGORILER = [
  'Altyapı',
  'Elektrik',
  'İnternet',
  'Temizlik',
  'Donanım',
  'Diğer',
];

export default function YeniBildirim() {
  const router = useRouter();

  const [baslik, setBaslik] = useState('');
  const [aciklama, setAciklama] = useState('');
  const [kategori, setKategori] = useState('Altyapı');
  const [fotograf, setFotograf] = useState(null);
  const [konum, setKonum] = useState(null);
  const [adres, setAdres] = useState('');
  const [islem, setIslem] = useState('');
  const islemSuruyor = useRef(false);
  const konumYukleniyor = islem === 'konum';
  const kaydediliyor = islem === 'kayit';

  function islemiBaslat(tur) {
    if (islemSuruyor.current) return false;

    islemSuruyor.current = true;
    setIslem(tur);
    return true;
  }

  function islemiBitir() {
    islemSuruyor.current = false;
    setIslem('');
  }

  // 1. Kamera ile fotoğraf çekme
  async function fotografCek() {
    if (!islemiBaslat('fotograf')) return;

    try {
      const izin =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!izin.granted) {
        Alert.alert(
          'İzin gerekli',
          'Kamera erişimine izin vermelisiniz.'
        );
        return;
      }

      const sonuc = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.6,
      });

      if (!sonuc.canceled) {
        setFotograf(sonuc.assets[0].uri);
      }

    } catch {
      Alert.alert('Hata', 'Kamera açılamadı.');
    } finally {
      islemiBitir();
    }
  }

  // 2. Galeriden fotoğraf seçme

  async function galeridenSec() {
    if (!islemiBaslat('fotograf')) return;

    try {
      const sonuc =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          quality: 0.6,
        });

      if (!sonuc.canceled) {
        setFotograf(sonuc.assets[0].uri);
      }

    } catch {
      Alert.alert('Hata', 'Galeri açılamadı.');
    } finally {
      islemiBitir();
    }
  }

  // 3. Mevcut konumu alma

  async function konumAl() {
    if (!islemiBaslat('konum')) return;

    try {
      const izin =
        await Location.requestForegroundPermissionsAsync();

      if (!izin.granted) {
        Alert.alert(
          'İzin gerekli',
          'Konum erişimine izin vermelisiniz.'
        );
        return;
      }

      const servisAcik =
        await Location.hasServicesEnabledAsync();

      if (!servisAcik) {
        Alert.alert(
          'Konum kapalı',
          'Cihazın konum servisini açınız.'
        );
        return;
      }

      const sonuc =
        await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

      const koordinatlar = {
        latitude: sonuc.coords.latitude,
        longitude: sonuc.coords.longitude,
      };

      setKonum(koordinatlar);
      setAdres('');

      // Koordinatları adres bilgisine dönüştür

      try {
        const adresler =
          await Location.reverseGeocodeAsync(
            koordinatlar
          );

        if (adresler.length > 0) {
          const a = adresler[0];

          const adresMetni = [
            a.street,
            a.district,
            a.city || a.subregion,
            a.region,
            a.country,
          ]
            .filter(Boolean)
            .join(', ');

          setAdres(adresMetni);
        }

      } catch {
        // Adres bulunamasa da koordinatlar korunur.
        setAdres('Adres bilgisi alınamadı.');
      }

    } catch {
      Alert.alert('Hata', 'Konum alınamadı.');

    } finally {
      islemiBitir();
    }
  }

  // 4. Bildirimi kaydetme

  async function kaydet() {
    if (islemSuruyor.current) return;

    if (!baslik.trim() || !aciklama.trim()) {
      Alert.alert(
        'Eksik bilgi',
        'Başlık ve açıklama giriniz.'
      );
      return;
    }

    if (!fotograf) {
      Alert.alert('Eksik bilgi', 'Fotoğraf ekleyiniz.');
      return;
    }

    if (!konum) {
      Alert.alert('Eksik bilgi', 'Konum bilgisi alınız.');
      return;
    }

    if (!islemiBaslat('kayit')) return;

    try {
      const id = Date.now() + '-' + Math.random().toString(36).slice(2);

      const kaliciFotograf =
        await fotografKaydet(fotograf, id);

      const yeniBildirim = {
        id: id,
        baslik: baslik.trim(),
        aciklama: aciklama.trim(),
        kategori: kategori,
        fotograf: kaliciFotograf,
        konum: konum,
        adres: adres,
        tarih: new Date().toISOString(),
        durum: 'Beklemede',
      };

      try {
        await bildirimKaydet(yeniBildirim);
      } catch (hata) {
        await fotografSil(kaliciFotograf);
        throw hata;
      }

      // Titreşim desteklenmese bile kayıt tamamlanır.
      try {
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        );
      } catch {
        console.log('Haptics kullanılamadı.');
      }

      Alert.alert(
        'Başarılı',
        'Bildiriminiz kaydedildi.',
        [
          {
            text: 'Tamam',
            onPress: () =>
              router.replace('/bildirimler'),
          },
        ]
      );

    } catch {
      Alert.alert(
        'Hata',
        'Bildirim kaydedilemedi.'
      );

    } finally {
      islemiBitir();
    }
  }

  // 5. Sayfanın arayüzü

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >

      <Text style={styles.etiket}>
        Sorunun fotoğrafı
      </Text>

      {fotograf ? (
        <Image
          source={{ uri: fotograf }}
          style={styles.fotograf}
          accessibilityLabel="Sorunun fotoğrafı"
          accessible
        />
      ) : (
        <View style={styles.fotografBos}>
          <Text style={{ fontSize: 45 }}>📷</Text>
          <Text>Henüz fotoğraf eklenmedi.</Text>
        </View>
      )}

      <View style={styles.satir}>
        <View style={{ flex: 1 }}>
          <Buton
            baslik="Kamera"
            onPress={fotografCek}
            disabled={Boolean(islem)}
          />
        </View>

        <View style={{ flex: 1 }}>
          <Buton
            baslik="Galeri"
            renk="#475569"
            onPress={galeridenSec}
            disabled={Boolean(islem)}
          />
        </View>
      </View>

      <Text style={styles.etiket}>
        Sorun başlığı
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Örn: Kaldırım arızası"
        accessibilityLabel="Sorun başlığı"
        value={baslik}
        onChangeText={setBaslik}
        editable={!kaydediliyor}
      />

      <Text style={styles.etiket}>
        Sorun kategorisi
      </Text>

      <View style={styles.kategoriler}>

        {KATEGORILER.map(item => (
          <Pressable
            key={item}
            onPress={() => setKategori(item)}
            accessibilityRole="button"
            accessibilityState={{ selected: kategori === item, disabled: kaydediliyor }}
            disabled={kaydediliyor}
            style={[
              styles.kategori,
              kategori === item && styles.seciliKategori,
            ]}
          >
            <Text
              style={{
                color: kategori === item
                  ? '#FFFFFF'
                  : '#334155',
              }}
            >
              {item}
            </Text>
          </Pressable>
        ))}

      </View>

      <Text style={styles.etiket}>
        Açıklama
      </Text>

      <TextInput
        style={[styles.input, styles.aciklama]}
        placeholder="Sorunu ayrıntılı olarak açıklayınız."
        accessibilityLabel="Açıklama"
        value={aciklama}
        onChangeText={setAciklama}
        editable={!kaydediliyor}
        multiline
      />

      <Text style={styles.etiket}>
        Konum bilgisi
      </Text>

      <Buton
        baslik={
          konumYukleniyor
            ? 'Konum alınıyor...'
            : '📍 Mevcut Konumumu Al'
        }
        onPress={konumAl}
        disabled={Boolean(islem)}
      />

      {konumYukleniyor && (
        <ActivityIndicator
          size="large"
          color="#145C50"
        />
      )}

      {konum && (
        <View style={styles.konumKart}>

          <Text style={styles.konumBaslik}>
            ✓ Konum alındı
          </Text>

          <Text>
            Enlem: {konum.latitude.toFixed(6)}
          </Text>

          <Text>
            Boylam: {konum.longitude.toFixed(6)}
          </Text>

          <Text>
            Adres: {adres || 'Adres bulunamadı.'}
          </Text>

        </View>
      )}

      <Buton
        baslik={
          kaydediliyor
            ? 'Kaydediliyor...'
            : 'Bildirimi Kaydet'
        }
        onPress={kaydet}
        disabled={Boolean(islem)}
      />

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    gap: 10,
    paddingBottom: 40,
  },
  etiket: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#334155',
    marginTop: 5,
  },
  fotograf: {
    width: '100%',
    height: 210,
    borderRadius: 12,
  },
  fotografBos: {
    height: 180,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  satir: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
  },
  aciklama: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  kategoriler: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kategori: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#E2E8F0',
    borderRadius: 20,
  },
  seciliKategori: {
    backgroundColor: '#145C50',
  },
  konumKart: {
    padding: 15,
    backgroundColor: '#DCEFE7',
    borderRadius: 10,
    gap: 6,
  },
  konumBaslik: {
    fontWeight: 'bold',
    color: '#145C50',
  },
});
