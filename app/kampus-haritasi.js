import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

import { bildirimleriGetir } from '../utils/storage';

const KATEGORI_RENKLERI = {
  Altyapı: '#DC2626',
  Elektrik: '#F97316',
  İnternet: '#7C3AED',
  Temizlik: '#16A34A',
  Donanım: '#2563EB',
  Diğer: '#CA8A04',
};

export default function KampusHaritasi() {
  const [bildirimler, setBildirimler] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hata, setHata] = useState(false);
  const harita = useRef(null);
  const haritaHazir = useRef(false);
  const yerlesimHazir = useRef(false);

  useEffect(() => {
    let aktif = true;

    async function veriGetir() {
      try {
        const liste = await bildirimleriGetir();
        if (aktif) setBildirimler(liste);
      } catch {
        if (aktif) setHata(true);
      } finally {
        if (aktif) setYukleniyor(false);
      }
    }

    veriGetir();

    return () => {
      aktif = false;
    };
  }, []);

  const konumluBildirimler = bildirimler.filter(bildirim => {
    const { latitude, longitude } = bildirim.konum ?? {};

    return Number.isFinite(latitude) && Math.abs(latitude) <= 90 &&
      Number.isFinite(longitude) && Math.abs(longitude) <= 180;
  });

  const ilkKonum = konumluBildirimler[0]?.konum;

  function konumlariGoster() {
    if (!haritaHazir.current || !yerlesimHazir.current || !ilkKonum) return;

    const konumlar = konumluBildirimler.map(item => item.konum);
    const farkliKonumVar = konumlar.some(konum =>
      konum.latitude !== ilkKonum.latitude || konum.longitude !== ilkKonum.longitude
    );
    if (!farkliKonumVar) return;

    harita.current?.fitToCoordinates(konumlar, {
      edgePadding: { top: 60, right: 40, bottom: 60, left: 40 },
      animated: false,
    });
  }

  if (yukleniyor) {
    return (
      <View style={styles.orta}>
        <ActivityIndicator accessibilityLabel="Bildirimler yükleniyor" size="large" color="#145C50" />
      </View>
    );
  }

  if (hata || !ilkKonum) {
    return (
      <View style={styles.orta}>
        <Text style={styles.mesaj}>
          {hata ? 'Bildirimler okunamadı.' : 'Haritada gösterilecek bildirim bulunamadı.'}
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
      <MapView
        ref={harita}
        style={styles.harita}
        initialRegion={{ ...ilkKonum, latitudeDelta: 0.005, longitudeDelta: 0.005 }}
        onLayout={() => {
          yerlesimHazir.current = true;
          konumlariGoster();
        }}
        onMapReady={() => {
          haritaHazir.current = true;
          konumlariGoster();
        }}
      >
        {konumluBildirimler.map(bildirim => (
          <Marker
            key={bildirim.id}
            coordinate={bildirim.konum}
            title={bildirim.baslik}
            description={bildirim.kategori}
            pinColor={KATEGORI_RENKLERI[bildirim.kategori] || KATEGORI_RENKLERI.Diğer}
          />
        ))}
      </MapView>

      <View style={styles.kategoriler}>
        {Object.entries(KATEGORI_RENKLERI).map(([kategori, renk]) => (
          <View key={kategori} style={styles.kategori}>
            <View style={[styles.isaret, { backgroundColor: renk }]} />
            <Text>{kategori}</Text>
          </View>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  harita: {
    flex: 1,
    width: '100%',
    borderRadius: 12,
  },
  orta: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mesaj: {
    textAlign: 'center',
    color: '#334155',
  },
  kategoriler: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
  },
  kategori: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  isaret: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
